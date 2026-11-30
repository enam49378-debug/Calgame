--[[
========================================================================
EXPORTADOR DE EMOTES / ANIMACIONES DE ROBLOX STUDIO -> CALFIGHT
========================================================================
Cómo usarlo en Roblox Studio (Command Bar / Barra de comandos):
  1) Abre cualquier lugar en Roblox Studio (un Baseplate vacío sirve).
  2) Cambia ASSET_ID abajo por el ID del emote/animación que quieres leer
     (ejemplo: 104263317795993 para Teto Birdbrain Dance: Part 1 of 3),
     O déjalo en nil para exportar el KeyframeSequence / CurveAnimation
     que tengas seleccionado en el Explorer.
  3) Pega y ejecuta este script en la Command Bar.
  4) Copia el texto del StringValue "CalFightEmoteJSON" creado en Workspace
     (o el bloque entre CALFIGHT_RBX_EMOTE_START y CALFIGHT_RBX_EMOTE_END en Output)
     y pégalo directo en CalFight (Rueda B -> Clic derecho -> "Pegar JSON Studio")
     o guárdalo en un .json y pásalo a:
       python tools/roblox_a_emote.py mi_baile.json --nombre "Teto Birdbrain" --loop
========================================================================
]]

local ASSET_ID = 104131847054135 -- pon nil para usar lo seleccionado en Explorer
local FPS = 24
local CUSTOM_NAME = "Jamal Brasil" -- opcional, siempre entre comillas (o nil)

local HttpService = game:GetService("HttpService")
local InsertService = game:GetService("InsertService")
local KeyframeSequenceProvider = game:GetService("KeyframeSequenceProvider")
local Selection = game:GetService("Selection")

local KEEP = {
	HumanoidRootPart = true, LowerTorso = true, UpperTorso = true, Torso = true, Head = true,
	LeftUpperArm = true, LeftLowerArm = true, RightUpperArm = true, RightLowerArm = true,
	LeftUpperLeg = true, LeftLowerLeg = true, RightUpperLeg = true, RightLowerLeg = true,
	["Left Arm"] = true, ["Right Arm"] = true, ["Left Leg"] = true, ["Right Leg"] = true,
}

local function round3(n)
	return math.floor(n * 1000 + 0.5) / 1000
end

local function cfToArray(cf)
	local x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22 = cf:GetComponents()
	return {
		round3(x), round3(y), round3(z),
		round3(r00), round3(r01), round3(r02),
		round3(r10), round3(r11), round3(r12),
		round3(r20), round3(r21), round3(r22),
	}
end

local function findAnimClip(root)
	if root:IsA("KeyframeSequence") or root:IsA("CurveAnimation") then
		return root
	end
	local direct = root:FindFirstChildWhichIsA("KeyframeSequence", true) or root:FindFirstChildWhichIsA("CurveAnimation", true)
	if direct then return direct end
	local animObj = root:IsA("Animation") and root or root:FindFirstChildWhichIsA("Animation", true)
	if animObj and animObj.AnimationId ~= "" then
		local ok0, objs = pcall(function() return game:GetObjects(animObj.AnimationId) end)
		if ok0 and type(objs) == "table" and objs[1] and (objs[1]:IsA("CurveAnimation") or objs[1]:IsA("KeyframeSequence")) then
			return objs[1]
		end
		local ok, seq = pcall(function()
			return KeyframeSequenceProvider:GetKeyframeSequenceAsync(animObj.AnimationId)
		end)
		if ok and seq then return seq end
	end
	return nil
end

local sourceObj = nil
local cleanupModel = nil

if ASSET_ID then
	local ok, loaded = pcall(function()
		return InsertService:LoadAsset(ASSET_ID)
	end)
	if not ok or not loaded then
		-- Segundo intento: si es un AnimationId directo
		local ok2, seq = pcall(function()
			return KeyframeSequenceProvider:GetKeyframeSequenceAsync("rbxassetid://" .. tostring(ASSET_ID))
		end)
		if ok2 and seq then
			sourceObj = seq
		else
			error("No se pudo cargar el asset " .. tostring(ASSET_ID) .. " en Roblox Studio: " .. tostring(loaded))
		end
	else
		cleanupModel = loaded
		sourceObj = findAnimClip(loaded)
	end
else
	local sel = Selection:Get()[1]
	if sel then sourceObj = findAnimClip(sel) end
end

assert(sourceObj, "No se encontró ningún KeyframeSequence ni CurveAnimation.")

local frames = {}
local animName = CUSTOM_NAME or sourceObj.Name or ("Roblox_" .. tostring(ASSET_ID or "Emote"))
local isLoop = true
pcall(function() isLoop = sourceObj.Loop end)
local length = 0

if sourceObj:IsA("KeyframeSequence") then
	local kfs = {}
	for _, d in ipairs(sourceObj:GetDescendants()) do
		if d:IsA("Keyframe") then table.insert(kfs, d) end
	end
	table.sort(kfs, function(a, b) return a.Time < b.Time end)
	local stride = #kfs > 180 and 2 or 1
	for idx = 1, #kfs, stride do
		local kf = kfs[idx]
		if kf.Time > length then length = kf.Time end
		local bones = {}
		for _, desc in ipairs(kf:GetDescendants()) do
			if desc:IsA("Pose") and KEEP[desc.Name] and desc.Weight > 0.001 then
				bones[desc.Name] = cfToArray(desc.CFrame)
			end
		end
		table.insert(frames, { t = round3(kf.Time), bones = bones })
	end
elseif sourceObj:IsA("CurveAnimation") then
	local boneFolders = {}
	for _, desc in ipairs(sourceObj:GetDescendants()) do
		if desc:IsA("Folder") and KEEP[desc.Name] then
			local posC = desc:FindFirstChildOfClass("Vector3Curve")
			local rotC = desc:FindFirstChildOfClass("EulerRotationCurve")
			if posC or rotC then
				boneFolders[desc.Name] = { pos = posC, rot = rotC }
				for _, cv in ipairs({ posC, rotC }) do
					if cv then
						for _, fc in ipairs(cv:GetChildren()) do
							if fc:IsA("FloatCurve") and fc.Length > 0 then
								local lastK = fc:GetKeyAtIndex(fc.Length)
								if lastK.Time > length then length = lastK.Time end
							end
						end
					end
				end
			end
		end
	end
	if length <= 0 then length = 1 end
	-- Si la animación es muy larga, ajusta FPS automáticamente para caber en un solo ModuleScript (<190 KB)
	local useFps = length > 9 and 18 or FPS
	local steps = math.max(2, math.floor(length * useFps + 0.5))
	for i = 0, steps do
		local t = math.min(i / useFps, length)
		local bones = {}
		for bName, data in pairs(boneFolders) do
			local cf = CFrame.new()
			if data.pos then
				local v = data.pos:GetValueAtTime(t)
				cf = CFrame.new(v[1] or 0, v[2] or 0, v[3] or 0)
			end
			if data.rot then
				cf = cf * data.rot:GetRotationAtTime(t)
			end
			bones[bName] = cfToArray(cf)
		end
		table.insert(frames, { t = round3(t), bones = bones })
	end
end

if cleanupModel then cleanupModel:Destroy() end

local payload = {
	name = animName,
	loop = isLoop,
	length = round3(math.max(0.25, length)),
	frames = frames,
}
local json = HttpService:JSONEncode(payload)
local wrapped = "--[[\nCALFIGHT_RBX_EMOTE_START\n" .. json .. "\nCALFIGHT_RBX_EMOTE_END\n]]\nreturn true"

local holder = workspace:FindFirstChild("CalFightEmoteJSON")
if holder then holder:Destroy() end
holder = Instance.new("ModuleScript")
holder.Name = "CalFightEmoteJSON"
holder.Source = wrapped
holder.Parent = workspace

print(string.format("[CalFight] LISTO '%s' (%.2fs, %d frames, %d bytes). Abre Workspace -> CalFightEmoteJSON, haz Ctrl+A y Ctrl+C!", animName, payload.length, #frames, #json))
