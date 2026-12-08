import { BirthdayConfig, RobloxScriptFile } from '../types/game';

function escapeLuauLongString(value: string): string {
  // Ensures long bracket strings [=[ ... ]=] never break even if user text contains ]=]
  return value.replace(/\]=\]/g, '] = ]');
}

export function generateLetterConfigLuau(config: BirthdayConfig): string {
  const letterEntries = config.letters
    .map((item) => {
      const safeName = escapeLuauLongString(item.friendName);
      const safeBody = escapeLuauLongString(item.letterContent);
      return `\t[${item.index}] = {\n\t\tNumber = "${item.paddedNumber}",\n\t\tFriendName = [=[${safeName}]=],\n\t\tLetterContent = [=[${safeBody}]=],\n\t},`;
    })
    .join('\n');

  return `-- ReplicatedStorage/Modules/LetterConfig (ModuleScript)
-- Edit the Birthday Girl's name, final personal message, and all ${config.letters.length} friend letters below.
-- Long brackets [=[ ... ]=] safely support multi-line paragraphs, quotes, and emojis.

local LetterConfig = {}

LetterConfig.BirthdayGirlName = [=[${escapeLuauLongString(config.birthdayGirlName)}]=]
LetterConfig.PersonalMessage = [=[${escapeLuauLongString(config.personalMessage)}]=]

LetterConfig.TotalEnvelopes = ${config.letters.length}

LetterConfig.Letters = {
${letterEntries}
}

return LetterConfig
`;
}

const COMMAND_BAR_BUILDER = `-- PASTE THIS ENTIRE SCRIPT INTO ROBLOX STUDIO'S COMMAND BAR AND PRESS ENTER ONCE.
-- View -> Command Bar (at the bottom of Roblox Studio).
-- It creates the complete Workspace hierarchy, all 7 stages, checkpoints, obstacles,
-- interactive objects, ONE central crate with 18 envelopes, hidden BirthdayAssets,
-- and ReplicatedStorage folders with ZERO missing references.

local Workspace = game:GetService("Workspace")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Lighting = game:GetService("Lighting")
local ServerScriptService = game:GetService("ServerScriptService")
local StarterPlayer = game:GetService("StarterPlayer")

local function getOrCreateFolder(parent, name)
\tlocal existing = parent:FindFirstChild(name)
\tif existing then
\t\texisting:Destroy()
\tend
\tlocal folder = Instance.new("Folder")
\tfolder.Name = name
\tfolder.Parent = parent
\treturn folder
end

local function makePart(parent, name, size, cframe, color, material, anchored, canCollide)
\tlocal part = Instance.new("Part")
\tpart.Name = name
\tpart.Size = size
\tpart.CFrame = cframe
\tpart.Color = color
\tpart.Material = material or Enum.Material.SmoothPlastic
\tpart.Anchored = if anchored == nil then true else anchored
\tpart.CanCollide = if canCollide == nil then true else canCollide
\tpart.TopSurface = Enum.SurfaceType.Smooth
\tpart.BottomSurface = Enum.SurfaceType.Smooth
\tpart.Parent = parent
\treturn part
end

local function addPrompt(parent, objectText, actionText, objectId, levelIndex, objectType, requiresPuzzle)
\tlocal prompt = Instance.new("ProximityPrompt")
\tprompt.Name = "InteractPrompt"
\tprompt.ObjectText = objectText
\tprompt.ActionText = actionText
\tprompt.KeyboardKeyCode = Enum.KeyCode.E
\tprompt.HoldDuration = 0
\tprompt.MaxActivationDistance = 10
\tprompt.RequiresLineOfSight = false
\tparent:SetAttribute("ObjectId", objectId)
\tparent:SetAttribute("LevelIndex", levelIndex)
\tparent:SetAttribute("ObjectType", objectType)
\tif requiresPuzzle then
\t\tparent:SetAttribute("RequiresPuzzle", true)
\tend
\tprompt.Parent = parent
\treturn prompt
end

local function buildRoomShell(folder, zCenter, floorColor, wallColor, width, depth, height)
\tlocal floor = makePart(folder, "Floor", Vector3.new(width, 2, depth), CFrame.new(0, 0, zCenter), floorColor, Enum.Material.Slate, true, true)
\tmakePart(folder, "Ceiling", Vector3.new(width, 2, depth), CFrame.new(0, height, zCenter), wallColor, Enum.Material.Concrete, true, true)
\tmakePart(folder, "WallLeft", Vector3.new(2, height, depth), CFrame.new(-width / 2, height / 2, zCenter), wallColor, Enum.Material.Concrete, true, true)
\tmakePart(folder, "WallRight", Vector3.new(2, height, depth), CFrame.new(width / 2, height / 2, zCenter), wallColor, Enum.Material.Concrete, true, true)
\tmakePart(folder, "WallBack", Vector3.new(width, height, 2), CFrame.new(0, height / 2, zCenter - depth / 2), wallColor, Enum.Material.Concrete, true, true)
\tmakePart(folder, "WallFront", Vector3.new(width, height, 2), CFrame.new(0, height / 2, zCenter + depth / 2), wallColor, Enum.Material.Concrete, true, true)

\tlocal lightPart = makePart(folder, "RoomLight", Vector3.new(4, 0.5, 4), CFrame.new(0, height - 1.5, zCenter), Color3.fromRGB(197, 161, 90), Enum.Material.Neon, true, false)
\tlocal pl = Instance.new("PointLight")
\tpl.Color = Color3.fromRGB(225, 200, 155)
\tpl.Range = 48
\tpl.Brightness = 1.2
\tpl.Parent = lightPart

\treturn floor
end

-- 1. Lighting Atmosphere (Dark Detective Noir)
Lighting.ClockTime = 0
Lighting.Brightness = 0.8
Lighting.Ambient = Color3.fromRGB(22, 24, 30)
Lighting.OutdoorAmbient = Color3.fromRGB(18, 20, 26)
Lighting.FogColor = Color3.fromRGB(18, 22, 28)
Lighting.FogEnd = 260

-- 2. ReplicatedStorage Structure
local modulesFolder = ReplicatedStorage:FindFirstChild("Modules") or Instance.new("Folder")
modulesFolder.Name = "Modules"
modulesFolder.Parent = ReplicatedStorage

local remoteFolder = getOrCreateFolder(ReplicatedStorage, "RemoteEvents")
local remoteDefinitions = {
\t{ Name = "SubmitAnswerRF", Class = "RemoteFunction" },
\t{ Name = "InteractObjectRE", Class = "RemoteEvent" },
\t{ Name = "PuzzleActionRE", Class = "RemoteEvent" },
\t{ Name = "OpenCrateRE", Class = "RemoteEvent" },
\t{ Name = "OpenEnvelopeRE", Class = "RemoteEvent" },
\t{ Name = "StateSyncRE", Class = "RemoteEvent" },
\t{ Name = "DialogueRE", Class = "RemoteEvent" },
\t{ Name = "BirthdayRevealRE", Class = "RemoteEvent" },
}
for _, def in ipairs(remoteDefinitions) do
\tlocal r = Instance.new(def.Class)
\tr.Name = def.Name
\tr.Parent = remoteFolder
end

local assetsFolder = ReplicatedStorage:FindFirstChild("Assets") or Instance.new("Folder")
assetsFolder.Name = "Assets"
assetsFolder.Parent = ReplicatedStorage

-- 3. Workspace Folders
local interactiveObjects = getOrCreateFolder(Workspace, "InteractiveObjects")
local npcsFolder = getOrCreateFolder(Workspace, "NPCs")
local checkpointsFolder = getOrCreateFolder(Workspace, "Checkpoints")
local birthdayAssets = getOrCreateFolder(Workspace, "BirthdayAssets")

local levelZ = {
\t[0] = 0,
\t[1] = -140,
\t[2] = -280,
\t[3] = -420,
\t[4] = -560,
\t[5] = -700,
\t[6] = -840,
}

local function addCheckpoint(levelIndex, zPos)
\tlocal cp = makePart(checkpointsFolder, "Checkpoint_" .. tostring(levelIndex), Vector3.new(8, 1, 8), CFrame.new(0, 1.5, zPos + 24), Color3.fromRGB(32, 43, 58), Enum.Material.Metal, true, true)
\tcp:SetAttribute("LevelIndex", levelIndex)
\treturn cp
end

-- SpawnLocation at Level 0
local existingSpawn = Workspace:FindFirstChildOfClass("SpawnLocation")
if existingSpawn then existingSpawn:Destroy() end
local spawn = Instance.new("SpawnLocation")
spawn.Name = "DetectiveSpawn"
spawn.Size = Vector3.new(8, 1, 8)
spawn.CFrame = CFrame.new(0, 1.5, 24)
spawn.Anchored = true
spawn.Color = Color3.fromRGB(32, 43, 58)
spawn.Material = Enum.Material.Metal
spawn.Duration = 0
spawn.Parent = Workspace

-- LEVEL 0: Detective Headquarters
local l0 = getOrCreateFolder(Workspace, "Level0_DetectiveHeadquarters")
buildRoomShell(l0, levelZ[0], Color3.fromRGB(48, 34, 24), Color3.fromRGB(23, 25, 30), 64, 72, 22)
addCheckpoint(0, levelZ[0])

makePart(l0, "DetectiveDesk", Vector3.new(12, 3.5, 6), CFrame.new(0, 2.75, 0), Color3.fromRGB(62, 40, 26), Enum.Material.Wood, true, true)
local env0 = makePart(interactiveObjects, "L0_Envelope", Vector3.new(2.2, 0.2, 1.5), CFrame.new(0, 4.6, 0), Color3.fromRGB(232, 221, 197), Enum.Material.SmoothPlastic, true, true)
addPrompt(env0, "Confidential Envelope", "Open Envelope", "l0_envelope", 0, "Dialogue")

local key0 = makePart(interactiveObjects, "L0_Key", Vector3.new(1.2, 0.3, 0.6), CFrame.new(-4, 4.65, 1), Color3.fromRGB(197, 161, 90), Enum.Material.Metal, true, true)
addPrompt(key0, "Brass Desk Key", "Collect Key", "l0_key", 0, "Evidence")

local photo0 = makePart(interactiveObjects, "L0_Photo", Vector3.new(1.8, 0.15, 2.2), CFrame.new(4, 4.6, -1), Color3.fromRGB(210, 210, 210), Enum.Material.SmoothPlastic, true, true)
addPrompt(photo0, "Manor Photograph", "Inspect Photo", "l0_photo", 0, "Evidence")

local doc0 = makePart(interactiveObjects, "L0_Document", Vector3.new(2.4, 3, 2.4), CFrame.new(-18, 2.5, -12), Color3.fromRGB(54, 60, 72), Enum.Material.Metal, true, true)
addPrompt(doc0, "Locked Filing Drawer", "Unlock & Read Case File", "l0_document", 0, "Evidence")

local board0 = makePart(interactiveObjects, "L0_Board", Vector3.new(10, 6, 0.6), CFrame.new(18, 6, -30), Color3.fromRGB(122, 88, 56), Enum.Material.Wood, true, true)
addPrompt(board0, "Investigation Board", "Examine Board", "l0_board", 0, "Evidence")

local q1Term = makePart(interactiveObjects, "L0_QuestionTerminal", Vector3.new(3, 5, 2), CFrame.new(0, 3.5, -30), Color3.fromRGB(32, 43, 58), Enum.Material.Metal, true, true)
addPrompt(q1Term, "Case Verification Terminal (Q1)", "Answer Q1", "q_terminal_0", 0, "QuestionTerminal")

-- LEVEL 1: The Abandoned Mansion
local l1 = getOrCreateFolder(Workspace, "Level1_AbandonedMansion")
buildRoomShell(l1, levelZ[1], Color3.fromRGB(35, 32, 38), Color3.fromRGB(28, 26, 32), 70, 80, 26)
addCheckpoint(1, levelZ[1])

local fp1 = makePart(interactiveObjects, "L1_Footprints", Vector3.new(4, 0.15, 6), CFrame.new(-12, 1.1, levelZ[1] + 10), Color3.fromRGB(70, 58, 48), Enum.Material.Sand, true, false)
addPrompt(fp1, "Dusty Footprints", "Trace Footprints", "l1_footprints", 1, "Evidence")

local clock1 = makePart(interactiveObjects, "L1_GrandfatherClock", Vector3.new(3.5, 11, 2.5), CFrame.new(-18, 6.5, levelZ[1] - 6), Color3.fromRGB(74, 45, 28), Enum.Material.Wood, true, true)
addPrompt(clock1, "Grandfather Clock", "Inspect Clock & Collect Key", "l1_clock", 1, "Evidence")

local books1 = makePart(interactiveObjects, "L1_BookshelfPuzzle", Vector3.new(8, 9, 2.5), CFrame.new(14, 5.5, levelZ[1] - 8), Color3.fromRGB(64, 42, 28), Enum.Material.Wood, true, true)
addPrompt(books1, "Library Bookshelf", "Arrange Secret Books", "l1_books", 1, "Puzzle")

-- Mansion Moving Platform Obby Segment
local platform1 = makePart(l1, "MansionMovingPlatform", Vector3.new(8, 1, 8), CFrame.new(0, 2, levelZ[1] - 18), Color3.fromRGB(197, 161, 90), Enum.Material.WoodPlanks, true, true)
platform1:SetAttribute("MoveAxis", "X")
platform1:SetAttribute("MoveDistance", 12)

local diary1 = makePart(interactiveObjects, "L1_Diary", Vector3.new(2, 0.4, 2.5), CFrame.new(0, 4, levelZ[1] - 30), Color3.fromRGB(120, 48, 48), Enum.Material.Leather, true, true)
addPrompt(diary1, "Investigator Diary", "Read Diary", "l1_diary", 1, "Evidence", true)

local q2Term = makePart(interactiveObjects, "L1_QuestionTerminal", Vector3.new(3, 5, 2), CFrame.new(0, 3.5, levelZ[1] - 36), Color3.fromRGB(32, 43, 58), Enum.Material.Metal, true, true)
addPrompt(q2Term, "Mansion Checkpoint (Q2)", "Answer Q2", "q_terminal_1", 1, "QuestionTerminal")

-- LEVEL 2: The Message Archives
local l2 = getOrCreateFolder(Workspace, "Level2_MessageArchives")
buildRoomShell(l2, levelZ[2], Color3.fromRGB(28, 32, 38), Color3.fromRGB(23, 25, 30), 66, 76, 22)
addCheckpoint(2, levelZ[2])

local rec1 = makePart(interactiveObjects, "L2_Record1", Vector3.new(3, 3, 2), CFrame.new(-16, 2.5, levelZ[2] + 8), Color3.fromRGB(58, 66, 78), Enum.Material.Metal, true, true)
addPrompt(rec1, "Archive Record #1", "Inspect Record #1", "l2_rec1", 2, "Evidence")

local rec2 = makePart(interactiveObjects, "L2_TypewriterKey", Vector3.new(3, 3, 2), CFrame.new(0, 2.5, levelZ[2]), Color3.fromRGB(70, 74, 84), Enum.Material.Metal, true, true)
addPrompt(rec2, "Typewriter & Cabinet Key", "Collect Key & Record #2", "l2_rec2", 2, "Evidence")

local cab2 = makePart(interactiveObjects, "L2_LockedCabinet", Vector3.new(4, 7, 3), CFrame.new(18, 4.5, levelZ[2] - 12), Color3.fromRGB(48, 56, 68), Enum.Material.Metal, true, true)
addPrompt(cab2, "Locked Filing Cabinet", "Decode Vamshi's Log", "l2_cabinet", 2, "Puzzle")

local q3Term = makePart(interactiveObjects, "L2_QuestionTerminal", Vector3.new(3, 5, 2), CFrame.new(0, 3.5, levelZ[2] - 34), Color3.fromRGB(32, 43, 58), Enum.Material.Metal, true, true)
addPrompt(q3Term, "Archive Terminal (Q3)", "Answer Q3", "q_terminal_2", 2, "QuestionTerminal")

-- LEVEL 3: The Secret Identity
local l3 = getOrCreateFolder(Workspace, "Level3_SecretIdentity")
buildRoomShell(l3, levelZ[3], Color3.fromRGB(30, 26, 28), Color3.fromRGB(20, 20, 24), 66, 76, 22)
addCheckpoint(3, levelZ[3])

local drawer3 = makePart(interactiveObjects, "L3_HiddenDrawer", Vector3.new(5, 3, 3), CFrame.new(-16, 2.5, levelZ[3] + 4), Color3.fromRGB(64, 44, 30), Enum.Material.Wood, true, true)
addPrompt(drawer3, "Hidden Drawer", "Search for Clue", "l3_drawer", 3, "Evidence")

local photos3 = makePart(interactiveObjects, "L3_IdentityPhotos", Vector3.new(6, 5, 0.6), CFrame.new(0, 5.5, levelZ[3] - 12), Color3.fromRGB(168, 58, 58), Enum.Material.Wood, true, true)
addPrompt(photos3, "Identity Evidence Board", "Match Identity Clues", "l3_photos", 3, "Puzzle")

local file3 = makePart(interactiveObjects, "L3_SecretFile", Vector3.new(2.5, 0.4, 3), CFrame.new(16, 3.5, levelZ[3] - 16), Color3.fromRGB(232, 221, 197), Enum.Material.SmoothPlastic, true, true)
addPrompt(file3, "Secret Identity Dossier", "Examine Dossier", "l3_secret_file", 3, "Evidence", true)

local q4Term = makePart(interactiveObjects, "L3_QuestionTerminal", Vector3.new(3, 5, 2), CFrame.new(0, 3.5, levelZ[3] - 34), Color3.fromRGB(32, 43, 58), Enum.Material.Metal, true, true)
addPrompt(q4Term, "Identity Terminal (Q4)", "Answer Q4", "q_terminal_3", 3, "QuestionTerminal")

-- LEVEL 4: The Food Laboratory
local l4 = getOrCreateFolder(Workspace, "Level4_FoodLaboratory")
buildRoomShell(l4, levelZ[4], Color3.fromRGB(38, 44, 52), Color3.fromRGB(28, 34, 42), 68, 76, 22)
addCheckpoint(4, levelZ[4])

local notes4 = makePart(interactiveObjects, "L4_LabNotes", Vector3.new(4, 3, 2.5), CFrame.new(-18, 2.5, levelZ[4] + 6), Color3.fromRGB(140, 148, 160), Enum.Material.Metal, true, true)
addPrompt(notes4, "Laboratory Research Notes", "Read Notes & Take Fridge Key", "l4_notes", 4, "Evidence")

local fridge4 = makePart(interactiveObjects, "L4_Refrigerator", Vector3.new(4, 8, 3.5), CFrame.new(18, 5, levelZ[4]), Color3.fromRGB(190, 198, 208), Enum.Material.Metal, true, true)
addPrompt(fridge4, "Locked Refrigerator", "Collect Ingredients", "l4_fridge", 4, "Evidence")

local machine4 = makePart(interactiveObjects, "L4_LabMachine", Vector3.new(6, 5, 4), CFrame.new(0, 3.5, levelZ[4] - 16), Color3.fromRGB(197, 161, 90), Enum.Material.Metal, true, true)
addPrompt(machine4, "Culinary Synthesizer", "Activate Machine & Match Ingredients", "l4_machine", 4, "Puzzle")

local q5Term = makePart(interactiveObjects, "L4_QuestionTerminal", Vector3.new(3, 5, 2), CFrame.new(0, 3.5, levelZ[4] - 34), Color3.fromRGB(32, 43, 58), Enum.Material.Metal, true, true)
addPrompt(q5Term, "Preference Terminal (Q5)", "Answer Q5", "q_terminal_4", 4, "QuestionTerminal")

-- LEVEL 5: The Final Security Facility
local l5 = getOrCreateFolder(Workspace, "Level5_SecurityFacility")
buildRoomShell(l5, levelZ[5], Color3.fromRGB(22, 26, 32), Color3.fromRGB(18, 20, 26), 68, 86, 24)
addCheckpoint(5, levelZ[5])

local gen5 = makePart(interactiveObjects, "L5_Generator", Vector3.new(5, 5, 4), CFrame.new(-20, 3.5, levelZ[5] + 12), Color3.fromRGB(197, 161, 90), Enum.Material.Metal, true, true)
addPrompt(gen5, "Bunker Generator", "Restore Facility Power", "l5_generator", 5, "Puzzle")

-- Security Laser Obstacles (touching resets player to Level 5 checkpoint)
for idx = 1, 3 do
\tlocal laser = makePart(l5, "SecurityLaser_" .. idx, Vector3.new(48, 0.5, 0.5), CFrame.new(0, 3.2 + (idx % 2) * 2.5, levelZ[5] - (idx * 8)), Color3.fromRGB(168, 58, 58), Enum.Material.Neon, true, false)
\tlaser:SetAttribute("IsLaser", true)
\tlaser:SetAttribute("LevelIndex", 5)
end

local q6Term = makePart(interactiveObjects, "L5_QuestionTerminal", Vector3.new(4, 6, 2.5), CFrame.new(0, 4, levelZ[5] - 38), Color3.fromRGB(32, 43, 58), Enum.Material.Metal, true, true)
addPrompt(q6Term, "Final Password Terminal (Q6)", "Enter 5-Char Password", "q_terminal_5", 5, "QuestionTerminal")

-- FINAL LEVEL: The Eighteen Secrets (Dark Underground Vault + ONE Large Wooden Crate)
local l6 = getOrCreateFolder(Workspace, "FinalLevel_EighteenSecrets")
buildRoomShell(l6, levelZ[6], Color3.fromRGB(24, 24, 28), Color3.fromRGB(16, 17, 22), 78, 84, 30)
addCheckpoint(6, levelZ[6])

-- Remove default room light brightness in Final Level for dramatic single spotlight
local finalRoomLight = l6:FindFirstChild("RoomLight")
if finalRoomLight and finalRoomLight:FindFirstChildOfClass("PointLight") then
\tlocal pl = finalRoomLight:FindFirstChildOfClass("PointLight")
\tpl.Brightness = 0.25
end

local spotlightHolder = makePart(l6, "SpotlightFixture", Vector3.new(3, 1, 3), CFrame.new(0, 27, levelZ[6]), Color3.fromRGB(30, 30, 34), Enum.Material.Metal, true, false)
local spot = Instance.new("SpotLight")
spot.Color = Color3.fromRGB(255, 234, 195)
spot.Face = Enum.NormalId.Bottom
spot.Angle = 45
spot.Range = 42
spot.Brightness = 4
spot.Parent = spotlightHolder

-- ONE LARGE WOODEN CRATE CONTAINING 18 ENVELOPES
local crateModel = Instance.new("Model")
crateModel.Name = "MysteriousCrate"
crateModel.Parent = interactiveObjects

local crateBase = makePart(crateModel, "CrateBase", Vector3.new(10, 5.5, 7), CFrame.new(0, 3.75, levelZ[6]), Color3.fromRGB(98, 66, 38), Enum.Material.WoodPlanks, true, true)
local crateLid = makePart(crateModel, "CrateLid", Vector3.new(10.4, 0.8, 7.4), CFrame.new(0, 6.9, levelZ[6]), Color3.fromRGB(122, 82, 48), Enum.Material.WoodPlanks, true, true)
crateModel.PrimaryPart = crateBase
addPrompt(crateBase, "Something has been hidden here for you.", "OPEN CRATE", "final_crate", 6, "Crate")

-- 20 Envelope Visual Models tucked inside the single crate
for i = 1, 20 do
\tlocal row = math.floor((i - 1) / 5)
\tlocal col = (i - 1) % 5
\tlocal xOffset = -3.2 + col * 1.6
\tlocal zOffset = levelZ[6] - 2.1 + row * 1.4
\tlocal envPart = makePart(crateModel, string.format("Envelope_%02d", i), Vector3.new(1.1, 0.15, 0.8), CFrame.new(xOffset, 5.8, zOffset), Color3.fromRGB(232, 221, 197), Enum.Material.SmoothPlastic, true, false)
\tenvPart.Transparency = 1
end

-- HIDDEN BIRTHDAY ASSETS (Strictly invisible & disabled until all 18 envelopes are opened!)
local cakeTable = makePart(birthdayAssets, "CakeTable", Vector3.new(8, 3, 8), CFrame.new(0, 2.5, levelZ[6] - 16), Color3.fromRGB(245, 245, 245), Enum.Material.Marble, true, false)
cakeTable.Transparency = 1
local cakeTier1 = makePart(birthdayAssets, "BirthdayCakeTier1", Vector3.new(4.5, 1.8, 4.5), CFrame.new(0, 4.9, levelZ[6] - 16), Color3.fromRGB(255, 232, 214), Enum.Material.SmoothPlastic, true, false)
cakeTier1.Transparency = 1
local cakeTier2 = makePart(birthdayAssets, "BirthdayCakeTier2", Vector3.new(3, 1.5, 3), CFrame.new(0, 6.55, levelZ[6] - 16), Color3.fromRGB(197, 161, 90), Enum.Material.SmoothPlastic, true, false)
cakeTier2.Transparency = 1

local balloonColors = {
\tColor3.fromRGB(197, 161, 90),
\tColor3.fromRGB(232, 122, 144),
\tColor3.fromRGB(116, 185, 255),
\tColor3.fromRGB(255, 216, 120),
}
for b = 1, 12 do
\tlocal angle = (b / 12) * math.pi * 2
\tlocal bx = math.cos(angle) * 20
\tlocal bz = levelZ[6] + math.sin(angle) * 20
\tlocal balloon = makePart(birthdayAssets, "Balloon_" .. b, Vector3.new(2.2, 2.6, 2.2), CFrame.new(bx, 11 + (b % 3) * 2, bz), balloonColors[(b % #balloonColors) + 1], Enum.Material.SmoothPlastic, true, false)
\tballoon.Shape = Enum.PartType.Ball
\tballoon.Transparency = 1
end

local celebrationLights = Instance.new("Folder")
celebrationLights.Name = "CelebrationLights"
celebrationLights.Parent = birthdayAssets
for lIdx = 1, 4 do
\tlocal lNode = makePart(celebrationLights, "FestiveLight_" .. lIdx, Vector3.new(1, 1, 1), CFrame.new((lIdx - 2.5) * 14, 22, levelZ[6] - 10), Color3.fromRGB(255, 215, 130), Enum.Material.Neon, true, false)
\tlNode.Transparency = 1
\tlocal cl = Instance.new("PointLight")
\tcl.Color = Color3.fromRGB(255, 210, 135)
\tcl.Range = 55
\tcl.Brightness = 2.4
\tcl.Enabled = false
\tcl.Parent = lNode
end

local fxNode = makePart(birthdayAssets, "ConfettiEmitterPart", Vector3.new(40, 1, 40), CFrame.new(0, 26, levelZ[6]), Color3.fromRGB(255, 255, 255), Enum.Material.SmoothPlastic, true, false)
fxNode.Transparency = 1
local confetti = Instance.new("ParticleEmitter")
confetti.Name = "ConfettiParticles"
confetti.Enabled = false
confetti.Rate = 45
confetti.Lifetime = NumberRange.new(4, 6)
confetti.Speed = NumberRange.new(6, 10)
confetti.EmissionDirection = Enum.NormalId.Bottom
confetti.Color = ColorSequence.new({
\tColorSequenceKeypoint.new(0, Color3.fromRGB(197, 161, 90)),
\tColorSequenceKeypoint.new(0.5, Color3.fromRGB(244, 143, 177)),
\tColorSequenceKeypoint.new(1, Color3.fromRGB(245, 245, 245)),
})
confetti.Size = NumberSequence.new(0.45)
confetti.Parent = fxNode

print("[CASE FILE #009] Workspace, 7 stages, checkpoints, 1 crate + 18 envelopes, and hidden BirthdayAssets created successfully.")
`;

const GAME_CONFIG_LUAU = `-- ReplicatedStorage/Modules/GameConfig (ModuleScript)
local GameConfig = {}

GameConfig.GameTitle = "CASE FILE #009"
GameConfig.SinglePlayerOnly = true

-- Set to false when publishing to Roblox with Game Settings -> Security -> Enable Studio Access to API Services turned ON.
-- Keeping true allows instant error-free testing inside Roblox Studio without DataStore setup.
GameConfig.DEV_MODE_SKIP_DATASTORE = true

GameConfig.Colors = {
\tCharcoal = Color3.fromRGB(23, 25, 30),
\tDarkBlue = Color3.fromRGB(32, 43, 58),
\tAntiqueGold = Color3.fromRGB(197, 161, 90),
\tPaperBeige = Color3.fromRGB(232, 221, 197),
\tWhite = Color3.fromRGB(245, 245, 245),
\tWarningRed = Color3.fromRGB(168, 58, 58),
\tSuccessGreen = Color3.fromRGB(72, 168, 108),
}

-- Optional legally-owned Roblox Audio Asset IDs (e.g. "rbxassetid://123456789").
-- Leave as "" if you have not uploaded/selected your own audio assets yet.
GameConfig.AudioIds = {
\tAmbientRain = "",
\tKeyPickup = "",
\tSwitchActivate = "",
\tDoorUnlock = "",
\tCorrectAnswer = "",
\tIncorrectAnswer = "",
\tEnvelopeOpen = "",
\tSuspenseChime = "",
\tCelebrationMusic = "",
}

GameConfig.Levels = {
\t[0] = {
\t\tName = "Detective Headquarters",
\t\tObjective = "Inspect the confidential envelope, collect the key, photo, and file, then examine the board.",
\t\tRequiredClues = { "l0_envelope", "l0_key", "l0_photo", "l0_document", "l0_board" },
\t},
\t[1] = {
\t\tName = "The Abandoned Mansion",
\t\tObjective = "Trace footprints, inspect the clock, solve the library bookshelf, and read the diary.",
\t\tRequiredClues = { "l1_footprints", "l1_clock", "l1_books", "l1_diary" },
\t},
\t[2] = {
\t\tName = "The Message Archives",
\t\tObjective = "Recover the archive records, typewriter key, and decode Vamshi's message log.",
\t\tRequiredClues = { "l2_rec1", "l2_rec2", "l2_cabinet" },
\t},
\t[3] = {
\t\tName = "The Secret Identity",
\t\tObjective = "Search the drawer for the MOMO clue, inspect the evidence board, and unseal the dossier.",
\t\tRequiredClues = { "l3_drawer", "l3_photos", "l3_secret_file" },
\t},
\t[4] = {
\t\tName = "The Food Laboratory",
\t\tObjective = "Read the lab notes, unlock the refrigerator, and run the culinary synthesizer.",
\t\tRequiredClues = { "l4_notes", "l4_fridge", "l4_machine" },
\t},
\t[5] = {
\t\tName = "The Final Security Facility",
\t\tObjective = "Restore generator power, cross the laser corridor, and reach the final password terminal.",
\t\tRequiredClues = { "l5_generator" },
\t},
\t[6] = {
\t\tName = "The Final Secrets",
\t\tObjective = "Open the central crate and read all 20 sealed envelopes.",
\t\tRequiredClues = {},
\t},
}

return GameConfig
`;

const QUESTION_CONFIG_LUAU = `-- ReplicatedStorage/Modules/QuestionConfig (ModuleScript)
-- Client-safe question definitions.
-- IMPORTANT: Expected answers are NEVER stored here; they live exclusively in ServerScriptService/QuestionAnswers.

local QuestionConfig = {}

QuestionConfig.Questions = {
\t[0] = {
\t\tNumberLabel = "Q1",
\t\tType = "Numeric4",
\t\tPrompt = "What's today's date?",
\t\tPlaceholder = "DDMM (4 digits)",
\t\tCorrectMessage = "Date verified. Investigation authorized.",
\t\tIncorrectMessage = "Incorrect date. Check the case details again.",
\t},
\t[1] = {
\t\tNumberLabel = "Q2",
\t\tType = "YesNo",
\t\tPrompt = "Are you a playgirl?",
\t\tCorrectMessage = "Interesting. Statement verified. Access granted.",
\t\tIncorrectMessage = "Incorrect response. Reconsider your testimony and try again.",
\t},
\t[2] = {
\t\tNumberLabel = "Q3",
\t\tType = "SingleChoice",
\t\tPrompt = "Vamshi em message pettadu neeku?",
\t\tOptions = { "Missing you", "Breakup", "None of the above" },
\t\tCorrectMessage = "Message identified. Communication record verified.",
\t\tIncorrectMessage = "Incorrect record. Check the message archive clues again.",
\t},
\t[3] = {
\t\tNumberLabel = "Q4",
\t\tType = "Text",
\t\tPrompt = "What's ur bf name?",
\t\tHint = "MOMO",
\t\tPlaceholder = "Enter name",
\t\tCorrectMessage = "Identity confirmed. Investigation continues.",
\t\tIncorrectMessage = "Identity unconfirmed. Check the MOMO hint and try again.",
\t},
\t[4] = {
\t\tNumberLabel = "Q5",
\t\tType = "YesNo",
\t\tPrompt = "Upma ishtama neeku?",
\t\tCorrectMessage = "Preference verified. Final security access unlocked.",
\t\tIncorrectMessage = "Preference mismatch. Check the food laboratory record again.",
\t},
\t[5] = {
\t\tNumberLabel = "Q6",
\t\tType = "Password5",
\t\tPrompt = "Spell Unmute?",
\t\tCorrectMessage = "PASSWORD ACCEPTED.\\n\\nFINAL INVESTIGATION ACCESS GRANTED.",
\t\tIncorrectMessage = "Incorrect password. Enter the exact five-character sequence.",
\t},
}

return QuestionConfig
`;

const DIALOGUE_CONFIG_LUAU = `-- ReplicatedStorage/Modules/DialogueConfig (ModuleScript)
local DialogueConfig = {}

DialogueConfig.ObjectDialogues = {
\tl0_envelope = {
\t\tSpeaker = "CONFIDENTIAL DISPATCH",
\t\tText = "Detective, your presence is required for a confidential investigation.\\n\\nA case has remained unsolved for a long time.\\n\\nYour first task is to identify the information hidden inside this office.\\n\\nProceed carefully. Every detail matters.",
\t\tItem = nil,
\t},
\tl0_key = {
\t\tSpeaker = "EVIDENCE COLLECTED",
\t\tText = "You found a brass desk key hidden beneath the detective blotter.",
\t\tItem = { Id = "office_key", Name = "Office Drawer Key", Category = "Key" },
\t},
\tl0_photo = {
\t\tSpeaker = "EVIDENCE COLLECTED",
\t\tText = "A photograph of an abandoned mansion. On the back is written: '09 December (DDMM)'.",
\t\tItem = { Id = "manor_photo", Name = "Manor Photograph", Category = "Photograph" },
\t},
\tl0_document = {
\t\tSpeaker = "CASE FILE #009",
\t\tText = "You unlocked the filing drawer. The confidential dossier bears date stamp 0912.",
\t\tItem = { Id = "case_dossier", Name = "Case Dossier (0912)", Category = "Document" },
\t},
\tl0_board = {
\t\tSpeaker = "INVESTIGATION BOARD",
\t\tText = "All clues in Headquarters are connected. Proceed to the Date Verification Terminal (Q1).",
\t\tItem = nil,
\t},
\tl1_footprints = {
\t\tSpeaker = "FIELD OBSERVATION",
\t\tText = "Fresh footprints lead straight toward the grandfather clock.",
\t\tItem = { Id = "footprints", Name = "Footprint Cast", Category = "Clue" },
\t},
\tl1_clock = {
\t\tSpeaker = "GRANDFATHER CLOCK",
\t\tText = "Behind the brass pendulum, you recover the Silver Library Key.",
\t\tItem = { Id = "library_key", Name = "Silver Library Key", Category = "Key" },
\t},
\tl1_books = {
\t\tSpeaker = "SECRET PASSAGE",
\t\tText = "You arranged the four volumes in order. A hidden alcove opens behind the bookshelf!",
\t\tItem = { Id = "book_cipher", Name = "Library Passage Key", Category = "Clue" },
\t},
\tl1_diary = {
\t\tSpeaker = "INVESTIGATOR DIARY",
\t\tText = "A leather diary and emblem photograph point toward the Message Archives. Checkpoint Q2 is ready.",
\t\tItem = { Id = "mansion_diary", Name = "Investigator Diary", Category = "Document" },
\t},
\tl2_rec1 = {
\t\tSpeaker = "ARCHIVE RECORD #01",
\t\tText = "An incomplete communication printout referencing Vamshi's archived messages.",
\t\tItem = { Id = "rec_01", Name = "Archive Record #01", Category = "Document" },
\t},
\tl2_rec2 = {
\t\tSpeaker = "TYPEWRITER TRAY",
\t\tText = "You collect Record #02 and the Steel Cabinet Key.",
\t\tItem = { Id = "cabinet_key", Name = "Steel Cabinet Key", Category = "Key" },
\t},
\tl2_cabinet = {
\t\tSpeaker = "DECODED MESSAGE LOG",
\t\tText = "Inside the locked cabinet, Vamshi's recovered message clearly reads: 'Missing you'. Proceed to Q3.",
\t\tItem = { Id = "vamshi_log", Name = "Vamshi's Message Log", Category = "Evidence" },
\t},
\tl3_drawer = {
\t\tSpeaker = "HIDDEN DRAWER",
\t\tText = "Underneath a false bottom sits a gold-ink note reading: MOMO.",
\t\tItem = { Id = "momo_note", Name = "MOMO Clue Note", Category = "Clue" },
\t},
\tl3_photos = {
\t\tSpeaker = "EVIDENCE BOARD",
\t\tText = "You link the candid polaroids around the MOMO clue, unsealing the identity file.",
\t\tItem = { Id = "identity_photos", Name = "Identity Polaroids", Category = "Photograph" },
\t},
\tl3_secret_file = {
\t\tSpeaker = "SECRET IDENTITY FILE",
\t\tText = "All identity clues are aligned. Proceed to Checkpoint Q4.",
\t\tItem = { Id = "identity_file", Name = "Secret Identity File", Category = "Evidence" },
\t},
\tl4_notes = {
\t\tSpeaker = "FOOD LAB NOTES",
\t\tText = "Research notes point to one repeated favorite dish. You take the Cold-Storage Key.",
\t\tItem = { Id = "fridge_key", Name = "Cold-Storage Key", Category = "Key" },
\t},
\tl4_fridge = {
\t\tSpeaker = "LOCKED REFRIGERATOR",
\t\tText = "You recover Roasted Semolina, Mustard Seeds, and Curry Leaves.",
\t\tItem = { Id = "upma_ingredients", Name = "Upma Ingredients", Category = "Clue" },
\t},
\tl4_machine = {
\t\tSpeaker = "CULINARY SYNTHESIZER",
\t\tText = "The machine confirms the final food preference record: UPMA. Proceed to Q5.",
\t\tItem = { Id = "food_record", Name = "Food Preference Record", Category = "Evidence" },
\t},
\tl5_generator = {
\t\tSpeaker = "BUNKER POWER RESTORED",
\t\tText = "Auxiliary generators are online! Cross the security lasers carefully to reach Terminal Q6.",
\t\tItem = { Id = "security_card", Name = "Vault Terminal Card", Category = "Key" },
\t},
}

return DialogueConfig
`;

const QUESTION_ANSWERS_LUAU = `-- ServerScriptService/QuestionAnswers (ModuleScript)
-- SERVER-ONLY MODULE: Never move this into ReplicatedStorage.
-- Handles authoritative server-side verification for Q1 through Q6.

local QuestionAnswers = {}

local function trim(str)
\treturn (str:gsub("^%s*(.-)%s*$", "%1"))
end

function QuestionAnswers.Validate(levelIndex, rawInput)
\tif typeof(rawInput) ~= "string" then
\t\treturn false
\tend

\tlocal cleaned = trim(rawInput)

\tif levelIndex == 0 then
\t\t-- Q1: Exact DDMM format "0912"
\t\treturn cleaned == "0912"
\telseif levelIndex == 1 then
\t\t-- Q2: "Are you a playgirl?" -> YES
\t\treturn string.upper(cleaned) == "YES"
\telseif levelIndex == 2 then
\t\t-- Q3: "Vamshi em message pettadu neeku?" -> "Missing you"
\t\treturn cleaned == "Missing you"
\telseif levelIndex == 3 then
\t\t-- Q4: "What's ur bf name?" -> "Arjun" (case-insensitive, trimmed)
\t\treturn string.lower(cleaned) == "arjun"
\telseif levelIndex == 4 then
\t\t-- Q5: "Upma ishtama neeku?" -> YES
\t\treturn string.upper(cleaned) == "YES"
\telseif levelIndex == 5 then
\t\t-- Q6: "Spell Unmute?" -> "UNMUT" (exact 5 chars, rejects UNMUTE)
\t\treturn #cleaned == 5 and string.upper(cleaned) == "UNMUT"
\tend

\treturn false
end

return QuestionAnswers
`;

const INVENTORY_MANAGER_LUAU = `-- ServerScriptService/InventoryManager (ModuleScript)
local InventoryManager = {}
local playerInventories = {}

function InventoryManager.InitPlayer(player, savedItems)
\tplayerInventories[player.UserId] = {}
\tif type(savedItems) == "table" then
\t\tfor _, item in ipairs(savedItems) do
\t\t\ttable.insert(playerInventories[player.UserId], item)
\t\tend
\tend
end

function InventoryManager.AddItem(player, itemData)
\tif not itemData or not itemData.Id then
\t\treturn false
\tend
\tlocal list = playerInventories[player.UserId]
\tif not list then
\t\tlist = {}
\t\tplayerInventories[player.UserId] = list
\tend
\tfor _, existing in ipairs(list) do
\t\tif existing.Id == itemData.Id then
\t\t\treturn false -- Prevent duplicate rewards
\t\tend
\tend
\ttable.insert(list, itemData)
\treturn true
end

function InventoryManager.GetItems(player)
\treturn playerInventories[player.UserId] or {}
end

function InventoryManager.Cleanup(player)
\tplayerInventories[player.UserId] = nil
end

return InventoryManager
`;

const LEVEL_MANAGER_LUAU = `-- ServerScriptService/LevelManager (ModuleScript)
local Workspace = game:GetService("Workspace")
local TweenService = game:GetService("TweenService")

local LevelManager = {}

function LevelManager.TeleportToLevel(player, levelIndex)
\tlocal checkpoints = Workspace:FindFirstChild("Checkpoints")
\tif not checkpoints then return end
\tlocal cp = checkpoints:FindFirstChild("Checkpoint_" .. tostring(levelIndex))
\tif not cp then return end

\tlocal character = player.Character or player.CharacterAdded:Wait()
\tlocal hrp = character:WaitForChild("HumanoidRootPart", 5)
\tif hrp then
\t\thrp.CFrame = cp.CFrame + Vector3.new(0, 4, 0)
\tend
end

function LevelManager.StartObstacles(getPlayerLevelFn)
\t-- Moving platform in Level 1 Mansion
\tlocal l1 = Workspace:FindFirstChild("Level1_AbandonedMansion")
\tif l1 then
\t\tlocal plat = l1:FindFirstChild("MansionMovingPlatform")
\t\tif plat and plat:IsA("BasePart") then
\t\t\tlocal startCF = plat.CFrame
\t\t\tlocal dist = plat:GetAttribute("MoveDistance") or 12
\t\t\ttask.spawn(function()
\t\t\t\twhile plat.Parent do
\t\t\t\t\tlocal t1 = TweenService:Create(plat, TweenInfo.new(2.5, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut), {
\t\t\t\t\t\tCFrame = startCF * CFrame.new(dist, 0, 0),
\t\t\t\t\t})
\t\t\t\t\tt1:Play()
\t\t\t\t\tt1.Completed:Wait()
\t\t\t\t\tlocal t2 = TweenService:Create(plat, TweenInfo.new(2.5, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut), {
\t\t\t\t\t\tCFrame = startCF * CFrame.new(-dist, 0, 0),
\t\t\t\t\t})
\t\t\t\t\tt2:Play()
\t\t\t\t\tt2.Completed:Wait()
\t\t\t\tend
\t\t\tend)
\t\tend
\tend

\t-- Security Lasers in Level 5 Facility
\tlocal l5 = Workspace:FindFirstChild("Level5_SecurityFacility")
\tif l5 then
\t\tfor _, obj in ipairs(l5:GetChildren()) do
\t\t\tif obj:IsA("BasePart") and obj:GetAttribute("IsLaser") then
\t\t\t\tlocal debounce = {}
\t\t\t\tobj.Touched:Connect(function(hit)
\t\t\t\t\tlocal char = hit.Parent
\t\t\t\t\tlocal player = game:GetService("Players"):GetPlayerFromCharacter(char)
\t\t\t\t\tif player and not debounce[player.UserId] then
\t\t\t\t\t\tdebounce[player.UserId] = true
\t\t\t\t\t\tlocal lvl = getPlayerLevelFn(player)
\t\t\t\t\t\tLevelManager.TeleportToLevel(player, lvl)
\t\t\t\t\t\ttask.delay(1, function()
\t\t\t\t\t\t\tdebounce[player.UserId] = nil
\t\t\t\t\t\tend)
\t\t\t\t\tend
\t\t\t\tend)
\t\t\tend
\t\tend
\tend
end

return LevelManager
`;

const PUZZLE_MANAGER_LUAU = `-- ServerScriptService/PuzzleManager (ModuleScript)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local GameConfig = require(ReplicatedStorage.Modules:WaitForChild("GameConfig"))

local PuzzleManager = {}
local playerClues = {}

function PuzzleManager.InitPlayer(player, savedClues)
\tlocal set = {}
\tif type(savedClues) == "table" then
\t\tfor _, id in ipairs(savedClues) do
\t\t\tset[id] = true
\t\tend
\tend
\tplayerClues[player.UserId] = set
end

function PuzzleManager.RecordClue(player, objectId)
\tlocal set = playerClues[player.UserId]
\tif not set then
\t\tset = {}
\t\tplayerClues[player.UserId] = set
\tend
\tset[objectId] = true
end

function PuzzleManager.HasClue(player, objectId)
\tlocal set = playerClues[player.UserId]
\treturn set ~= nil and set[objectId] == true
end

function PuzzleManager.GetClueList(player)
\tlocal result = {}
\tlocal set = playerClues[player.UserId]
\tif set then
\t\tfor k, v in pairs(set) do
\t\t\tif v then table.insert(result, k) end
\t\tend
\tend
\treturn result
end

function PuzzleManager.IsLevelReadyForQuestion(player, levelIndex)
\tlocal levelDef = GameConfig.Levels[levelIndex]
\tif not levelDef then return false end
\tlocal set = playerClues[player.UserId] or {}
\tfor _, reqId in ipairs(levelDef.RequiredClues) do
\t\tif not set[reqId] then
\t\t\treturn false
\t\tend
\tend
\treturn true
end

function PuzzleManager.Cleanup(player)
\tplayerClues[player.UserId] = nil
end

return PuzzleManager
`;

const ENVELOPE_MANAGER_LUAU = `-- ServerScriptService/EnvelopeManager (ModuleScript)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local TweenService = game:GetService("TweenService")

local LetterConfig = require(ReplicatedStorage.Modules:WaitForChild("LetterConfig"))

local EnvelopeManager = {}
local playerStates = {}

function EnvelopeManager.InitPlayer(player, crateOpened, openedMap)
\tlocal state = {
\t\tCrateOpened = crateOpened == true,
\t\tOpened = {},
\t}
\tif type(openedMap) == "table" then
\t\tfor k, v in pairs(openedMap) do
\t\t\tlocal num = tonumber(k)
\t\t\tif num and v == true then
\t\t\t\tstate.Opened[num] = true
\t\t\tend
\t\tend
\tend
\tplayerStates[player.UserId] = state
end

function EnvelopeManager.OpenCrate(player)
\tlocal state = playerStates[player.UserId]
\tif not state then return false end
\tif state.CrateOpened then return true end
\tstate.CrateOpened = true

\t-- Animate the single central wooden crate lid opening
\tlocal interactive = Workspace:FindFirstChild("InteractiveObjects")
\tlocal crateModel = interactive and interactive:FindFirstChild("MysteriousCrate")
\tif crateModel then
\t\tlocal lid = crateModel:FindFirstChild("CrateLid")
\t\tif lid and lid:IsA("BasePart") then
\t\t\tTweenService:Create(lid, TweenInfo.new(1.1, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
\t\t\t\tCFrame = lid.CFrame * CFrame.new(0, 2.2, -3.2) * CFrame.Angles(math.rad(-42), 0, 0),
\t\t\t}):Play()
\t\tend
\t\tfor _, child in ipairs(crateModel:GetChildren()) do
\t\t\tif string.sub(child.Name, 1, 9) == "Envelope_" and child:IsA("BasePart") then
\t\t\t\tTweenService:Create(child, TweenInfo.new(0.8), { Transparency = 0 }):Play()
\t\t\tend
\t\tend
\tend

\treturn true
end

function EnvelopeManager.OpenEnvelope(player, envelopeIndex)
\tlocal state = playerStates[player.UserId]
\tif not state or not state.CrateOpened then return nil end

\tlocal idx = tonumber(envelopeIndex)
\tif not idx or idx < 1 or idx > LetterConfig.TotalEnvelopes then
\t\treturn nil
\tend

\tlocal wasNew = not state.Opened[idx]
\tstate.Opened[idx] = true

\tlocal count = EnvelopeManager.GetDiscoveredCount(player)
\tlocal allDiscovered = (count >= LetterConfig.TotalEnvelopes)
\treturn {
\t\tIndex = idx,
\t\tWasNew = wasNew,
\t\tDiscoveredCount = count,
\t\tAllDiscovered = allDiscovered,
\t\tLetter = LetterConfig.Letters[idx],
\t}
end

function EnvelopeManager.GetDiscoveredCount(player)
\tlocal state = playerStates[player.UserId]
\tif not state then return 0 end
\tlocal count = 0
\tfor i = 1, LetterConfig.TotalEnvelopes do
\t\tif state.Opened[i] then
\t\t\tcount += 1
\t\tend
\tend
\treturn count
end

function EnvelopeManager.GetState(player)
\tlocal state = playerStates[player.UserId]
\tif not state then
\t\treturn { CrateOpened = false, OpenedList = {}, DiscoveredCount = 0 }
\tend
\tlocal list = {}
\tfor i = 1, LetterConfig.TotalEnvelopes do
\t\tif state.Opened[i] then
\t\t\ttable.insert(list, i)
\t\tend
\tend
\treturn {
\t\tCrateOpened = state.CrateOpened,
\t\tOpenedList = list,
\t\tDiscoveredCount = EnvelopeManager.GetDiscoveredCount(player),
\t}
end

function EnvelopeManager.Cleanup(player)
\tplayerStates[player.UserId] = nil
end

return EnvelopeManager
`;

const BIRTHDAY_REVEAL_LUAU = `-- ServerScriptService/BirthdayRevealManager (ModuleScript)
local Workspace = game:GetService("Workspace")
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local LetterConfig = require(ReplicatedStorage.Modules:WaitForChild("LetterConfig"))
local BirthdayRevealManager = {}
local triggeredForPlayer = {}

function BirthdayRevealManager.Trigger(player, revealRemote)
\tif triggeredForPlayer[player.UserId] then
\t\treturn
\tend
\ttriggeredForPlayer[player.UserId] = true

\t-- Step 1: Notify client to show "You have uncovered every secret." and fade to black
\trevealRemote:FireClient(player, "StartFade", {
\t\tBirthdayGirlName = LetterConfig.BirthdayGirlName,
\t\tPersonalMessage = LetterConfig.PersonalMessage,
\t})

\t-- Step 2: During black screen, transform the dark chamber into the warm birthday room
\ttask.delay(3.0, function()
\t\tlocal birthdayAssets = Workspace:FindFirstChild("BirthdayAssets")
\t\tif birthdayAssets then
\t\t\tfor _, desc in ipairs(birthdayAssets:GetDescendants()) do
\t\t\t\tif desc:IsA("BasePart") then
\t\t\t\t\tif desc.Name ~= "ConfettiEmitterPart" and not string.match(desc.Name, "^FestiveLight_") then
\t\t\t\t\t\tTweenService:Create(desc, TweenInfo.new(1.5), { Transparency = 0 }):Play()
\t\t\t\t\t\tdesc.CanCollide = true
\t\t\t\t\tend
\t\t\t\telseif desc:IsA("PointLight") or desc:IsA("ParticleEmitter") then
\t\t\t\t\tdesc.Enabled = true
\t\t\t\tend
\t\t\tend
\t\tend

\t\t-- Brighten room lighting warmly
\t\tTweenService:Create(Lighting, TweenInfo.new(2.0), {
\t\t\tBrightness = 2.2,
\t\t\tAmbient = Color3.fromRGB(165, 138, 110),
\t\t\tOutdoorAmbient = Color3.fromRGB(145, 120, 95),
\t\t\tFogEnd = 800,
\t\t}):Play()

\t\trevealRemote:FireClient(player, "ShowCelebration", {
\t\t\tBirthdayGirlName = LetterConfig.BirthdayGirlName,
\t\t\tPersonalMessage = LetterConfig.PersonalMessage,
\t\t})
\tend)
end

function BirthdayRevealManager.Cleanup(player)
\ttriggeredForPlayer[player.UserId] = nil
end

return BirthdayRevealManager
`;

const GAME_MANAGER_LUAU = `-- ServerScriptService/GameManager (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local GameConfig = require(Modules:WaitForChild("GameConfig"))
local QuestionConfig = require(Modules:WaitForChild("QuestionConfig"))
local DialogueConfig = require(Modules:WaitForChild("DialogueConfig"))

local QuestionAnswers = require(script.Parent:WaitForChild("QuestionAnswers"))
local InventoryManager = require(script.Parent:WaitForChild("InventoryManager"))
local LevelManager = require(script.Parent:WaitForChild("LevelManager"))
local PuzzleManager = require(script.Parent:WaitForChild("PuzzleManager"))
local EnvelopeManager = require(script.Parent:WaitForChild("EnvelopeManager"))
local BirthdayRevealManager = require(script.Parent:WaitForChild("BirthdayRevealManager"))

local RemoteEvents = ReplicatedStorage:WaitForChild("RemoteEvents")
local SubmitAnswerRF = RemoteEvents:WaitForChild("SubmitAnswerRF")
local InteractObjectRE = RemoteEvents:WaitForChild("InteractObjectRE")
local PuzzleActionRE = RemoteEvents:WaitForChild("PuzzleActionRE")
local OpenCrateRE = RemoteEvents:WaitForChild("OpenCrateRE")
local OpenEnvelopeRE = RemoteEvents:WaitForChild("OpenEnvelopeRE")
local StateSyncRE = RemoteEvents:WaitForChild("StateSyncRE")
local DialogueRE = RemoteEvents:WaitForChild("DialogueRE")
local BirthdayRevealRE = RemoteEvents:WaitForChild("BirthdayRevealRE")

local playerUnlockedLevel = {}
local playerRevealDone = {}

local useDataStore = (not GameConfig.DEV_MODE_SKIP_DATASTORE) and (not RunService:IsStudio())
local CaseStore = nil
if useDataStore then
\tlocal ok, store = pcall(function()
\t\treturn DataStoreService:GetDataStore("CaseFile009_Progress_v1")
\tend)
\tif ok then CaseStore = store end
end

local function savePlayerProgress(player)
\tif not CaseStore then return end
\tlocal envState = EnvelopeManager.GetState(player)
\tlocal payload = {
\t\tUnlockedLevel = playerUnlockedLevel[player.UserId] or 0,
\t\tClues = PuzzleManager.GetClueList(player),
\t\tInventory = InventoryManager.GetItems(player),
\t\tCrateOpened = envState.CrateOpened,
\t\tOpenedList = envState.OpenedList,
\t\tRevealDone = playerRevealDone[player.UserId] == true,
\t}
\tpcall(function()
\t\tCaseStore:SetAsync("Player_" .. tostring(player.UserId), payload)
\tend)
end

local function syncClient(player)
\tlocal lvl = playerUnlockedLevel[player.UserId] or 0
\tlocal envState = EnvelopeManager.GetState(player)
\tStateSyncRE:FireClient(player, {
\t\tUnlockedLevel = lvl,
\t\tClues = PuzzleManager.GetClueList(player),
\t\tInventory = InventoryManager.GetItems(player),
\t\tCrateOpened = envState.CrateOpened,
\t\tOpenedEnvelopes = envState.OpenedList,
\t\tDiscoveredCount = envState.DiscoveredCount,
\t\tRevealDone = playerRevealDone[player.UserId] == true,
\t})
end

-- Enforce single-player session setup & initialize player progress
Players.PlayerAdded:Connect(function(player)
\tif #Players:GetPlayers() > 1 then
\t\tplayer:Kick("CASE FILE #009 is a single-player private investigation. Please join a private server.")
\t\treturn
\tend

\tlocal saved = nil
\tif CaseStore then
\t\tlocal ok, data = pcall(function()
\t\t\treturn CaseStore:GetAsync("Player_" .. tostring(player.UserId))
\t\tend)
\t\tif ok and type(data) == "table" then
\t\t\tsaved = data
\t\tend
\tend

\tlocal startLevel = (saved and tonumber(saved.UnlockedLevel)) or 0
\tplayerUnlockedLevel[player.UserId] = startLevel
\tplayerRevealDone[player.UserId] = (saved and saved.RevealDone == true) or false

\tInventoryManager.InitPlayer(player, saved and saved.Inventory)
\tPuzzleManager.InitPlayer(player, saved and saved.Clues)

\tlocal openedMap = {}
\tif saved and type(saved.OpenedList) == "table" then
\t\tfor _, idx in ipairs(saved.OpenedList) do
\t\t\topenedMap[idx] = true
\t\tend
\tend
\tEnvelopeManager.InitPlayer(player, saved and saved.CrateOpened, openedMap)

\tplayer.CharacterAdded:Connect(function()
\t\ttask.wait(0.3)
\t\tLevelManager.TeleportToLevel(player, playerUnlockedLevel[player.UserId] or 0)
\t\tsyncClient(player)
\tend)
end)

Players.PlayerRemoving:Connect(function(player)
\tsavePlayerProgress(player)
\tplayerUnlockedLevel[player.UserId] = nil
\tplayerRevealDone[player.UserId] = nil
\tInventoryManager.Cleanup(player)
\tPuzzleManager.Cleanup(player)
\tEnvelopeManager.Cleanup(player)
\tBirthdayRevealManager.Cleanup(player)
end)

-- Wire all ProximityPrompts inside Workspace.InteractiveObjects
local interactiveObjects = Workspace:WaitForChild("InteractiveObjects")
for _, desc in ipairs(interactiveObjects:GetDescendants()) do
\tif desc:IsA("ProximityPrompt") then
\t\tdesc.Triggered:Connect(function(player)
\t\t\tlocal parentObj = desc.Parent
\t\t\tif not parentObj then return end
\t\t\tlocal objectId = parentObj:GetAttribute("ObjectId")
\t\t\tlocal levelIndex = parentObj:GetAttribute("LevelIndex")
\t\t\tlocal objectType = parentObj:GetAttribute("ObjectType")

\t\t\tlocal unlocked = playerUnlockedLevel[player.UserId] or 0
\t\t\tif levelIndex and levelIndex > unlocked then
\t\t\t\tDialogueRE:FireClient(player, "SYSTEM", "Access denied. Complete previous investigation stages first.")
\t\t\t\treturn
\t\t\tend

\t\t\tif objectType == "QuestionTerminal" then
\t\t\t\tif not PuzzleManager.IsLevelReadyForQuestion(player, levelIndex) then
\t\t\t\t\tDialogueRE:FireClient(player, "INVESTIGATION INCOMPLETE", "Examine all clues and puzzles in this area before unlocking the checkpoint question.")
\t\t\t\t\treturn
\t\t\t\tend
\t\t\t\tInteractObjectRE:FireClient(player, "OpenQuestion", levelIndex)
\t\t\telseif objectType == "Crate" then
\t\t\t\tEnvelopeManager.OpenCrate(player)
\t\t\t\tsyncClient(player)
\t\t\t\tOpenCrateRE:FireClient(player)
\t\t\telse
\t\t\t\tPuzzleManager.RecordClue(player, objectId)
\t\t\t\tlocal d = DialogueConfig.ObjectDialogues[objectId]
\t\t\t\tif d then
\t\t\t\t\tif d.Item then
\t\t\t\t\t\tInventoryManager.AddItem(player, d.Item)
\t\t\t\t\tend
\t\t\t\t\tDialogueRE:FireClient(player, d.Speaker, d.Text)
\t\t\t\tend
\t\t\t\tsyncClient(player)
\t\t\t\tsavePlayerProgress(player)
\t\t\tend
\t\tend)
\tend
end

-- Authoritative Server Question Verification
SubmitAnswerRF.OnServerInvoke = function(player, levelIndex, submittedAnswer)
\tlocal unlocked = playerUnlockedLevel[player.UserId] or 0
\tif levelIndex ~= unlocked then
\t\treturn { Success = false, Message = "You cannot bypass sequential investigation checkpoints." }
\tend
\tif not PuzzleManager.IsLevelReadyForQuestion(player, levelIndex) then
\t\treturn { Success = false, Message = "Complete the stage investigation clues first." }
\tend

\tlocal qMeta = QuestionConfig.Questions[levelIndex]
\tif not qMeta then
\t\treturn { Success = false, Message = "Invalid question checkpoint." }
\tend

\tlocal isCorrect = QuestionAnswers.Validate(levelIndex, submittedAnswer)
\tif isCorrect then
\t\tlocal nextLevel = math.min(6, levelIndex + 1)
\t\tplayerUnlockedLevel[player.UserId] = nextLevel
\t\tsavePlayerProgress(player)
\t\tsyncClient(player)
\t\ttask.delay(1.4, function()
\t\t\tif player.Parent then
\t\t\t\tLevelManager.TeleportToLevel(player, nextLevel)
\t\t\tend
\t\tend)
\t\treturn { Success = true, Message = qMeta.CorrectMessage, NextLevel = nextLevel }
\telse
\t\treturn { Success = false, Message = qMeta.IncorrectMessage }
\tend
end

-- Handle Opening Individual Envelopes (1..18)
OpenEnvelopeRE.OnServerEvent:Connect(function(player, envelopeIndex)
\tlocal unlocked = playerUnlockedLevel[player.UserId] or 0
\tif unlocked < 6 then return end

\tlocal result = EnvelopeManager.OpenEnvelope(player, envelopeIndex)
\tif not result then return end

\tOpenEnvelopeRE:FireClient(player, result)
\tsyncClient(player)
\tsavePlayerProgress(player)

\tif result.AllDiscovered and not playerRevealDone[player.UserId] then
\t\tplayerRevealDone[player.UserId] = true
\t\tsavePlayerProgress(player)
\t\ttask.delay(1.2, function()
\t\t\tif player.Parent then
\t\t\t\tBirthdayRevealManager.Trigger(player, BirthdayRevealRE)
\t\t\tend
\t\tend)
\tend
end)

-- Start moving platform & laser obstacles
LevelManager.StartObstacles(function(player)
\treturn playerUnlockedLevel[player.UserId] or 0
end)
`;

const UI_BUILDER_LUAU = `-- StarterPlayer/StarterPlayerScripts/UIBuilder (ModuleScript)
-- Programmatically constructs all 7 ScreenGuis with consistent dark detective styling.
-- Zero missing StarterGui paths or nil-index errors.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local GameConfig = require(ReplicatedStorage.Modules:WaitForChild("GameConfig"))

local UIBuilder = {}
local C = GameConfig.Colors

local function addCorner(parent, radius)
\tlocal c = Instance.new("UICorner")
\tc.CornerRadius = UDim.new(0, radius or 8)
\tc.Parent = parent
\treturn c
end

local function addStroke(parent, color, thickness)
\tlocal s = Instance.new("UIStroke")
\ts.Color = color or C.AntiqueGold
\ts.Thickness = thickness or 1
\ts.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
\ts.Parent = parent
\treturn s
end

local function makeLabel(parent, name, text, size, pos, fontSize, color, font)
\tlocal lbl = Instance.new("TextLabel")
\tlbl.Name = name
\tlbl.Text = text or ""
\tlbl.Size = size
\tlbl.Position = pos
\tlbl.BackgroundTransparency = 1
\tlbl.TextColor3 = color or C.White
\tlbl.TextSize = fontSize or 16
\tlbl.Font = font or Enum.Font.GothamMedium
\tlbl.TextWrapped = true
\tlbl.TextXAlignment = Enum.TextXAlignment.Left
\tlbl.Parent = parent
\treturn lbl
end

local function makeButton(parent, name, text, size, pos, bgColor, textColor)
\tlocal btn = Instance.new("TextButton")
\tbtn.Name = name
\tbtn.Text = text
\tbtn.Size = size
\tbtn.Position = pos
\tbtn.BackgroundColor3 = bgColor or C.DarkBlue
\tbtn.TextColor3 = textColor or C.White
\tbtn.TextSize = 15
\tbtn.Font = Enum.Font.GothamBold
\tbtn.AutoButtonColor = true
\tbtn.Parent = parent
\taddCorner(btn, 6)
\treturn btn
end

function UIBuilder.BuildAll()
\tlocal playerGui = Players.LocalPlayer:WaitForChild("PlayerGui")
\tlocal guis = {}

\t-- 1. DetectiveHUD
\tlocal hud = Instance.new("ScreenGui")
\thud.Name = "DetectiveHUD"
\thud.ResetOnSpawn = false
\thud.Parent = playerGui

\tlocal topBar = Instance.new("Frame")
\ttopBar.Name = "TopBar"
\ttopBar.Size = UDim2.new(0, 420, 0, 125)
\ttopBar.Position = UDim2.new(0, 20, 0, 20)
\ttopBar.BackgroundColor3 = C.Charcoal
\ttopBar.BackgroundTransparency = 0.08
\ttopBar.Parent = hud
\taddCorner(topBar, 8)
\taddStroke(topBar, C.AntiqueGold, 1)

\tmakeLabel(topBar, "Title", "CASE FILE #009", UDim2.new(1, -24, 0, 22), UDim2.new(0, 12, 0, 8), 18, C.AntiqueGold, Enum.Font.Merriweather)
\tlocal lvlLbl = makeLabel(topBar, "LevelLabel", "Level 0: Detective Headquarters", UDim2.new(1, -24, 0, 20), UDim2.new(0, 12, 0, 32), 14, C.White, Enum.Font.GothamBold)
\tlocal objLbl = makeLabel(topBar, "ObjectiveLabel", "Inspect the confidential envelope on the desk.", UDim2.new(1, -24, 0, 40), UDim2.new(0, 12, 0, 54), 13, C.PaperBeige, Enum.Font.Gotham)
\tlocal evLbl = makeLabel(topBar, "EvidenceLabel", "Evidence: 0  |  Press [E] to interact", UDim2.new(1, -130, 0, 20), UDim2.new(0, 12, 0, 98), 12, C.AntiqueGold, Enum.Font.GothamMedium)
\tlocal invBtn = makeButton(topBar, "OpenInventoryBtn", "Evidence Bag", UDim2.new(0, 110, 0, 26), UDim2.new(1, -122, 0, 94), C.DarkBlue, C.White)
\taddStroke(invBtn, C.AntiqueGold, 1)

\tguis.HUD = { Gui = hud, LevelLabel = lvlLbl, ObjectiveLabel = objLbl, EvidenceLabel = evLbl, InventoryBtn = invBtn }

\t-- 2. DialogueUI
\tlocal dGui = Instance.new("ScreenGui")
\tdGui.Name = "DialogueUI"
\tdGui.ResetOnSpawn = false
\tdGui.Enabled = false
\tdGui.Parent = playerGui

\tlocal dBox = Instance.new("Frame")
\tdBox.Size = UDim2.new(0, 620, 0, 210)
\tdBox.Position = UDim2.new(0.5, -310, 1, -240)
\tdBox.BackgroundColor3 = C.Charcoal
\tdBox.Parent = dGui
\taddCorner(dBox, 10)
\taddStroke(dBox, C.AntiqueGold, 1.5)

\tlocal dSpeaker = makeLabel(dBox, "Speaker", "NARRATOR", UDim2.new(1, -32, 0, 24), UDim2.new(0, 16, 0, 14), 14, C.AntiqueGold, Enum.Font.GothamBold)
\tlocal dBody = makeLabel(dBox, "Body", "", UDim2.new(1, -32, 0, 118), UDim2.new(0, 16, 0, 42), 15, C.White, Enum.Font.Gotham)
\tlocal dCont = makeButton(dBox, "ContinueBtn", "Continue", UDim2.new(0, 130, 0, 34), UDim2.new(1, -146, 1, -46), C.AntiqueGold, C.Charcoal)
\tguis.Dialogue = { Gui = dGui, Speaker = dSpeaker, Body = dBody, ContinueBtn = dCont }

\t-- 3. QuestionUI (Reusable for Numeric4, YesNo, SingleChoice, Text, Password5)
\tlocal qGui = Instance.new("ScreenGui")
\tqGui.Name = "QuestionUI"
\tqGui.ResetOnSpawn = false
\tqGui.Enabled = false
\tqGui.Parent = playerGui

\tlocal qBox = Instance.new("Frame")
\tqBox.Size = UDim2.new(0, 520, 0, 380)
\tqBox.Position = UDim2.new(0.5, -260, 0.5, -190)
\tqBox.BackgroundColor3 = C.Charcoal
\tqBox.Parent = qGui
\taddCorner(qBox, 10)
\taddStroke(qBox, C.AntiqueGold, 1.5)

\tlocal qNum = makeLabel(qBox, "QNum", "CHECKPOINT Q1", UDim2.new(1, -80, 0, 20), UDim2.new(0, 20, 0, 16), 13, C.AntiqueGold, Enum.Font.GothamBold)
\tlocal qClose = makeButton(qBox, "CloseBtn", "X", UDim2.new(0, 32, 0, 32), UDim2.new(1, -46, 0, 12), C.DarkBlue, C.White)
\tlocal qPrompt = makeLabel(qBox, "QPrompt", "", UDim2.new(1, -40, 0, 54), UDim2.new(0, 20, 0, 44), 20, C.White, Enum.Font.Merriweather)
\tlocal qInputHost = Instance.new("Frame")
\tqInputHost.Size = UDim2.new(1, -40, 0, 175)
\tqInputHost.Position = UDim2.new(0, 20, 0, 105)
\tqInputHost.BackgroundTransparency = 1
\tqInputHost.Parent = qBox

\tlocal qFeedback = makeLabel(qBox, "Feedback", "", UDim2.new(1, -40, 0, 42), UDim2.new(0, 20, 0, 286), 14, C.PaperBeige, Enum.Font.GothamMedium)
\tlocal qSubmit = makeButton(qBox, "SubmitBtn", "Submit Answer", UDim2.new(1, -40, 0, 38), UDim2.new(0, 20, 1, -50), C.AntiqueGold, C.Charcoal)

\tguis.Question = {
\t\tGui = qGui, Num = qNum, CloseBtn = qClose, Prompt = qPrompt,
\t\tInputHost = qInputHost, Feedback = qFeedback, SubmitBtn = qSubmit,
\t}

\t-- 4. InventoryUI
\tlocal iGui = Instance.new("ScreenGui")
\tiGui.Name = "InventoryUI"
\tiGui.ResetOnSpawn = false
\tiGui.Enabled = false
\tiGui.Parent = playerGui

\tlocal iBox = Instance.new("Frame")
\tiBox.Size = UDim2.new(0, 460, 0, 360)
\tiBox.Position = UDim2.new(0.5, -230, 0.5, -180)
\tiBox.BackgroundColor3 = C.Charcoal
\tiBox.Parent = iGui
\taddCorner(iBox, 10)
\taddStroke(iBox, C.AntiqueGold, 1.5)
\tmakeLabel(iBox, "Header", "COLLECTED EVIDENCE", UDim2.new(1, -70, 0, 26), UDim2.new(0, 18, 0, 16), 16, C.AntiqueGold, Enum.Font.GothamBold)
\tlocal iClose = makeButton(iBox, "CloseBtn", "Close", UDim2.new(0, 74, 0, 28), UDim2.new(1, -90, 0, 14), C.DarkBlue, C.White)
\tlocal iScroll = Instance.new("ScrollingFrame")
\tiScroll.Size = UDim2.new(1, -36, 1, -66)
\tiScroll.Position = UDim2.new(0, 18, 0, 52)
\tiScroll.BackgroundTransparency = 1
\tiScroll.AutomaticCanvasSize = Enum.AutomaticSize.Y
\tiScroll.ScrollBarThickness = 6
\tiScroll.Parent = iBox
\tlocal iLayout = Instance.new("UIListLayout")
\tiLayout.Padding = UDim.new(0, 8)
\tiLayout.Parent = iScroll
\tguis.Inventory = { Gui = iGui, CloseBtn = iClose, List = iScroll }

\t-- 5. LetterCollectionUI (18 Envelopes Grid)
\tlocal lcGui = Instance.new("ScreenGui")
\tlcGui.Name = "LetterCollectionUI"
\tlcGui.ResetOnSpawn = false
\tlcGui.Enabled = false
\tlcGui.Parent = playerGui

\tlocal lcBox = Instance.new("Frame")
\tlcBox.Size = UDim2.new(0, 680, 0, 450)
\tlcBox.Position = UDim2.new(0.5, -340, 0.5, -225)
\tlcBox.BackgroundColor3 = C.Charcoal
\tlcBox.Parent = lcGui
\taddCorner(lcBox, 12)
\taddStroke(lcBox, C.AntiqueGold, 1.5)

\tmakeLabel(lcBox, "Heading", "THE SECRET LETTERS", UDim2.new(0.6, 0, 0, 28), UDim2.new(0, 24, 0, 18), 20, C.AntiqueGold, Enum.Font.Merriweather)
\tlocal lcCounter = makeLabel(lcBox, "Counter", "LETTERS DISCOVERED: 0/20", UDim2.new(0.5, 0, 0, 20), UDim2.new(0, 24, 0, 48), 14, C.PaperBeige, Enum.Font.GothamBold)
\tlocal lcClose = makeButton(lcBox, "CloseBtn", "Close", UDim2.new(0, 80, 0, 30), UDim2.new(1, -104, 0, 18), C.DarkBlue, C.White)

\tlocal lcGridFrame = Instance.new("Frame")
\tlcGridFrame.Size = UDim2.new(1, -48, 1, -96)
\tlcGridFrame.Position = UDim2.new(0, 24, 0, 80)
\tlcGridFrame.BackgroundTransparency = 1
\tlcGridFrame.Parent = lcBox
\tlocal grid = Instance.new("UIGridLayout")
\tgrid.CellSize = UDim2.new(0, 96, 0, 96)
\tgrid.CellPadding = UDim2.new(0, 10, 0, 10)
\tgrid.Parent = lcGridFrame

\tguis.LetterCollection = { Gui = lcGui, Counter = lcCounter, CloseBtn = lcClose, Grid = lcGridFrame }

\t-- 6. LetterReadingUI (Handwritten Parchment Reader)
\tlocal lrGui = Instance.new("ScreenGui")
\tlrGui.Name = "LetterReadingUI"
\tlrGui.ResetOnSpawn = false
\tlrGui.Enabled = false
\tlrGui.Parent = playerGui

\tlocal lrPaper = Instance.new("Frame")
\tlrPaper.Size = UDim2.new(0, 580, 0, 460)
\tlrPaper.Position = UDim2.new(0.5, -290, 0.5, -230)
\tlrPaper.BackgroundColor3 = C.PaperBeige
\tlrPaper.Parent = lrGui
\taddCorner(lrPaper, 8)
\taddStroke(lrPaper, C.AntiqueGold, 2)

\tlocal lrFriend = makeLabel(lrPaper, "FriendHeading", "From Friend", UDim2.new(1, -140, 0, 32), UDim2.new(0, 28, 0, 22), 22, C.Charcoal, Enum.Font.Merriweather)
\tlocal lrClose = makeButton(lrPaper, "CloseBtn", "Close", UDim2.new(0, 84, 0, 32), UDim2.new(1, -108, 0, 20), C.Charcoal, C.PaperBeige)
\tlocal lrScroll = Instance.new("ScrollingFrame")
\tlrScroll.Size = UDim2.new(1, -56, 1, -124)
\tlrScroll.Position = UDim2.new(0, 28, 0, 64)
\tlrScroll.BackgroundTransparency = 1
\tlrScroll.AutomaticCanvasSize = Enum.AutomaticSize.Y
\tlrScroll.ScrollBarThickness = 6
\tlrScroll.Parent = lrPaper
\tlocal lrContent = makeLabel(lrScroll, "Content", "", UDim2.new(1, -12, 0, 0), UDim2.new(0, 0, 0, 0), 17, Color3.fromRGB(36, 30, 24), Enum.Font.Merriweather)
\tlrContent.AutomaticSize = Enum.AutomaticSize.Y

\tlocal lrPrev = makeButton(lrPaper, "PrevBtn", "< Previous", UDim2.new(0, 120, 0, 34), UDim2.new(0, 28, 1, -48), C.DarkBlue, C.White)
\tlocal lrNext = makeButton(lrPaper, "NextBtn", "Next >", UDim2.new(0, 120, 0, 34), UDim2.new(1, -148, 1, -48), C.DarkBlue, C.White)

\tguis.LetterReading = {
\t\tGui = lrGui, FriendHeading = lrFriend, Content = lrContent,
\t\tCloseBtn = lrClose, PrevBtn = lrPrev, NextBtn = lrNext,
\t}

\t-- 7. FinalBirthdayUI (Fade to Black + Reveal Banner)
\tlocal fbGui = Instance.new("ScreenGui")
\tfbGui.Name = "FinalBirthdayUI"
\tfbGui.ResetOnSpawn = false
\tfbGui.IgnoreGuiInset = true
\tfbGui.Enabled = false
\tfbGui.Parent = playerGui

\tlocal fadeOverlay = Instance.new("Frame")
\tfadeOverlay.Name = "FadeOverlay"
\tfadeOverlay.Size = UDim2.new(1, 0, 1, 0)
\tfadeOverlay.BackgroundColor3 = Color3.fromRGB(0, 0, 0)
\tfadeOverlay.BackgroundTransparency = 1
\tfadeOverlay.Parent = fbGui

\tlocal secretText = makeLabel(fadeOverlay, "SecretText", "You have uncovered every secret.", UDim2.new(0.8, 0, 0, 50), UDim2.new(0.1, 0, 0.45, 0), 28, C.AntiqueGold, Enum.Font.Merriweather)
\tsecretText.TextXAlignment = Enum.TextXAlignment.Center
\tsecretText.TextTransparency = 1

\tlocal banner = Instance.new("Frame")
\tbanner.Name = "CelebrationBanner"
\tbanner.Size = UDim2.new(0, 620, 0, 160)
\tbanner.Position = UDim2.new(0.5, -310, 0, 36)
\tbanner.BackgroundColor3 = C.Charcoal
\tbanner.BackgroundTransparency = 0.12
\tbanner.Visible = false
\tbanner.Parent = fbGui
\taddCorner(banner, 12)
\taddStroke(banner, C.AntiqueGold, 2)

\tlocal bTitle = makeLabel(banner, "BirthdayTitle", "HAPPY BIRTHDAY!", UDim2.new(1, -32, 0, 42), UDim2.new(0, 16, 0, 18), 26, C.AntiqueGold, Enum.Font.Merriweather)
\tbTitle.TextXAlignment = Enum.TextXAlignment.Center
\tlocal bMsg = makeLabel(banner, "PersonalMsg", "", UDim2.new(1, -32, 0, 54), UDim2.new(0, 16, 0, 64), 15, C.White, Enum.Font.Gotham)
\tbMsg.TextXAlignment = Enum.TextXAlignment.Center
\tlocal bLettersBtn = makeButton(banner, "RevisitLettersBtn", "Open All Letters Again", UDim2.new(0, 210, 0, 32), UDim2.new(0.5, -105, 1, -42), C.AntiqueGold, C.Charcoal)

\tguis.FinalBirthday = {
\t\tGui = fbGui, FadeOverlay = fadeOverlay, SecretText = secretText,
\t\tBanner = banner, Title = bTitle, Message = bMsg, RevisitBtn = bLettersBtn,
\t}

\treturn guis
end

return UIBuilder
`;

const INTERACTION_CONTROLLER_LUAU = `-- StarterPlayer/StarterPlayerScripts/InteractionController (LocalScript)
local ProximityPromptService = game:GetService("ProximityPromptService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")

local GameConfig = require(ReplicatedStorage:WaitForChild("Modules"):WaitForChild("GameConfig"))

-- Style ProximityPrompts consistently
ProximityPromptService.PromptShown:Connect(function(prompt)
\tprompt.Style = Enum.ProximityPromptStyle.Default
end)

-- Optional configurable interaction click sound
ProximityPromptService.PromptTriggered:Connect(function()
\tlocal sid = GameConfig.AudioIds.SwitchActivate
\tif sid and sid ~= "" then
\t\tlocal s = Instance.new("Sound")
\t\ts.SoundId = sid
\t\ts.Volume = 0.4
\t\ts.Parent = SoundService
\t\ts:Play()
\t\ts.Ended:Connect(function() s:Destroy() end)
\tend
end)
`;

const CLIENT_CONTROLLER_LUAU = `-- StarterPlayer/StarterPlayerScripts/ClientController (LocalScript)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local SoundService = game:GetService("SoundService")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local GameConfig = require(Modules:WaitForChild("GameConfig"))
local QuestionConfig = require(Modules:WaitForChild("QuestionConfig"))
local LetterConfig = require(Modules:WaitForChild("LetterConfig"))

local RemoteEvents = ReplicatedStorage:WaitForChild("RemoteEvents")
local SubmitAnswerRF = RemoteEvents:WaitForChild("SubmitAnswerRF")
local InteractObjectRE = RemoteEvents:WaitForChild("InteractObjectRE")
local OpenCrateRE = RemoteEvents:WaitForChild("OpenCrateRE")
local OpenEnvelopeRE = RemoteEvents:WaitForChild("OpenEnvelopeRE")
local StateSyncRE = RemoteEvents:WaitForChild("StateSyncRE")
local DialogueRE = RemoteEvents:WaitForChild("DialogueRE")
local BirthdayRevealRE = RemoteEvents:WaitForChild("BirthdayRevealRE")

local UIBuilder = require(script.Parent:WaitForChild("UIBuilder"))
local UI = UIBuilder.BuildAll()
local C = GameConfig.Colors

local currentState = {
\tUnlockedLevel = 0,
\tInventory = {},
\tOpenedEnvelopes = {},
\tDiscoveredCount = 0,
}

local currentQuestionLevel = nil
local currentAnswerValue = ""
local currentLetterIndex = 1

local function playOptionalSound(soundId, looped)
\tif not soundId or soundId == "" then return end
\tlocal s = Instance.new("Sound")
\ts.SoundId = soundId
\ts.Looped = looped == true
\ts.Volume = 0.5
\ts.Parent = SoundService
\ts:Play()
\tif not looped then
\t\ts.Ended:Connect(function() s:Destroy() end)
\tend
end

-- Dialogue UI
UI.Dialogue.ContinueBtn.MouseButton1Click:Connect(function()
\tUI.Dialogue.Gui.Enabled = false
end)

DialogueRE.OnClientEvent:Connect(function(speaker, text)
\tUI.Dialogue.Speaker.Text = tostring(speaker)
\tUI.Dialogue.Body.Text = tostring(text)
\tUI.Dialogue.Gui.Enabled = true
end)

-- Inventory UI
local function refreshInventoryUI()
\tfor _, child in ipairs(UI.Inventory.List:GetChildren()) do
\t\tif child:IsA("Frame") then child:Destroy() end
\tend
\tfor _, item in ipairs(currentState.Inventory or {}) do
\t\tlocal row = Instance.new("Frame")
\t\trow.Size = UDim2.new(1, -10, 0, 44)
\t\trow.BackgroundColor3 = C.DarkBlue
\t\trow.Parent = UI.Inventory.List
\t\tlocal corner = Instance.new("UICorner")
\t\tcorner.CornerRadius = UDim.new(0, 6)
\t\tcorner.Parent = row

\t\tlocal lbl = Instance.new("TextLabel")
\t\tlbl.Size = UDim2.new(1, -20, 1, 0)
\t\tlbl.Position = UDim2.new(0, 10, 0, 0)
\t\tlbl.BackgroundTransparency = 1
\t\tlbl.Text = string.format("[%s]  %s", tostring(item.Category), tostring(item.Name))
\t\tlbl.TextColor3 = C.White
\t\tlbl.TextSize = 14
\t\tlbl.Font = Enum.Font.GothamMedium
\t\tlbl.TextXAlignment = Enum.TextXAlignment.Left
\t\tlbl.Parent = row
\tend
end

UI.HUD.InventoryBtn.MouseButton1Click:Connect(function()
\trefreshInventoryUI()
\tUI.Inventory.Gui.Enabled = not UI.Inventory.Gui.Enabled
end)
UI.Inventory.CloseBtn.MouseButton1Click:Connect(function()
\tUI.Inventory.Gui.Enabled = false
end)

-- Reusable Question System (Numeric4, YesNo, SingleChoice, Text, Password5)
local function openQuestionModal(levelIndex)
\tlocal q = QuestionConfig.Questions[levelIndex]
\tif not q then return end
\tcurrentQuestionLevel = levelIndex
\tcurrentAnswerValue = ""
\tUI.Question.Num.Text = "CHECKPOINT " .. q.NumberLabel
\tUI.Question.Prompt.Text = q.Prompt
\tUI.Question.Feedback.Text = ""
\tUI.Question.Feedback.TextColor3 = C.PaperBeige
\tUI.Question.SubmitBtn.Visible = true

\tfor _, child in ipairs(UI.Question.InputHost:GetChildren()) do
\t\tchild:Destroy()
\tend

\tif q.Type == "Numeric4" or q.Type == "Text" or q.Type == "Password5" then
\t\tlocal box = Instance.new("TextBox")
\t\tbox.Size = UDim2.new(1, 0, 0, 48)
\t\tbox.Position = UDim2.new(0, 0, 0, 16)
\t\tbox.BackgroundColor3 = C.DarkBlue
\t\tbox.TextColor3 = C.White
\t\tbox.PlaceholderText = q.Placeholder or (q.Type == "Password5" and "5-character password" or "Type answer")
\t\tbox.Text = ""
\t\tbox.TextSize = 20
\t\tbox.Font = Enum.Font.Code
\t\tbox.ClearTextOnFocus = false
\t\tbox.Parent = UI.Question.InputHost
\t\tlocal c = Instance.new("UICorner")
\t\tc.CornerRadius = UDim.new(0, 6)
\t\tc.Parent = box

\t\tbox:GetPropertyChangedSignal("Text"):Connect(function()
\t\t\tlocal txt = box.Text
\t\t\tif q.Type == "Numeric4" then
\t\t\t\ttxt = string.sub(txt:gsub("%D", ""), 1, 4)
\t\t\t\tif box.Text ~= txt then box.Text = txt end
\t\t\telseif q.Type == "Password5" then
\t\t\t\ttxt = string.sub(string.upper(txt:gsub("%s", "")), 1, 5)
\t\t\t\tif box.Text ~= txt then box.Text = txt end
\t\t\tend
\t\t\tcurrentAnswerValue = txt
\t\tend)

\t\tif q.Hint then
\t\t\tlocal hintBtn = Instance.new("TextButton")
\t\t\thintBtn.Size = UDim2.new(0, 150, 0, 34)
\t\t\thintBtn.Position = UDim2.new(0, 0, 0, 80)
\t\t\thintBtn.BackgroundColor3 = C.DarkBlue
\t\t\thintBtn.TextColor3 = C.AntiqueGold
\t\t\thintBtn.Text = "Show Hint"
\t\t\thintBtn.Font = Enum.Font.GothamBold
\t\t\thintBtn.TextSize = 14
\t\t\thintBtn.Parent = UI.Question.InputHost
\t\t\tlocal hc = Instance.new("UICorner")
\t\t\thc.CornerRadius = UDim.new(0, 6)
\t\t\thc.Parent = hintBtn

\t\t\tlocal hintLbl = Instance.new("TextLabel")
\t\t\thintLbl.Size = UDim2.new(1, -165, 0, 34)
\t\t\thintLbl.Position = UDim2.new(0, 165, 0, 80)
\t\t\thintLbl.BackgroundTransparency = 1
\t\t\thintLbl.TextColor3 = C.AntiqueGold
\t\t\thintLbl.TextSize = 16
\t\t\thintLbl.Font = Enum.Font.GothamBold
\t\t\thintLbl.Text = ""
\t\t\thintLbl.TextXAlignment = Enum.TextXAlignment.Left
\t\t\thintLbl.Parent = UI.Question.InputHost

\t\t\thintBtn.MouseButton1Click:Connect(function()
\t\t\t\thintLbl.Text = "HINT: " .. q.Hint
\t\t\tend)
\t\tend
\telseif q.Type == "YesNo" then
\t\tlocal yesBtn = Instance.new("TextButton")
\t\tyesBtn.Size = UDim2.new(0.47, 0, 0, 64)
\t\tyesBtn.Position = UDim2.new(0, 0, 0, 30)
\t\tyesBtn.BackgroundColor3 = C.DarkBlue
\t\tyesBtn.TextColor3 = C.White
\t\tyesBtn.Text = "YES"
\t\tyesBtn.Font = Enum.Font.GothamBold
\t\tyesBtn.TextSize = 20
\t\tyesBtn.Parent = UI.Question.InputHost
\t\tlocal yc = Instance.new("UICorner") yc.CornerRadius = UDim.new(0, 8) yc.Parent = yesBtn

\t\tlocal noBtn = Instance.new("TextButton")
\t\tnoBtn.Size = UDim2.new(0.47, 0, 0, 64)
\t\tnoBtn.Position = UDim2.new(0.53, 0, 0, 30)
\t\tnoBtn.BackgroundColor3 = C.DarkBlue
\t\tnoBtn.TextColor3 = C.White
\t\tnoBtn.Text = "NO"
\t\tnoBtn.Font = Enum.Font.GothamBold
\t\tnoBtn.TextSize = 20
\t\tnoBtn.Parent = UI.Question.InputHost
\t\tlocal nc = Instance.new("UICorner") nc.CornerRadius = UDim.new(0, 8) nc.Parent = noBtn

\t\tlocal function selectYN(choice)
\t\t\tcurrentAnswerValue = choice
\t\t\tyesBtn.BackgroundColor3 = if choice == "YES" then C.AntiqueGold else C.DarkBlue
\t\t\tyesBtn.TextColor3 = if choice == "YES" then C.Charcoal else C.White
\t\t\tnoBtn.BackgroundColor3 = if choice == "NO" then C.AntiqueGold else C.DarkBlue
\t\t\tnoBtn.TextColor3 = if choice == "NO" then C.Charcoal else C.White
\t\tend
\t\tyesBtn.MouseButton1Click:Connect(function() selectYN("YES") end)
\t\tnoBtn.MouseButton1Click:Connect(function() selectYN("NO") end)
\telseif q.Type == "SingleChoice" then
\t\tlocal optionButtons = {}
\t\tfor idx, optText in ipairs(q.Options or {}) do
\t\t\tlocal btn = Instance.new("TextButton")
\t\t\tbtn.Size = UDim2.new(1, 0, 0, 44)
\t\t\tbtn.Position = UDim2.new(0, 0, 0, (idx - 1) * 52)
\t\t\tbtn.BackgroundColor3 = C.DarkBlue
\t\t\tbtn.TextColor3 = C.White
\t\t\tbtn.Text = optText
\t\t\tbtn.Font = Enum.Font.GothamMedium
\t\t\tbtn.TextSize = 16
\t\t\tbtn.Parent = UI.Question.InputHost
\t\t\tlocal oc = Instance.new("UICorner") oc.CornerRadius = UDim.new(0, 6) oc.Parent = btn
\t\t\toptionButtons[idx] = btn

\t\t\tbtn.MouseButton1Click:Connect(function()
\t\t\t\tcurrentAnswerValue = optText
\t\t\t\tfor _, b in ipairs(optionButtons) do
\t\t\t\t\tb.BackgroundColor3 = C.DarkBlue
\t\t\t\t\tb.TextColor3 = C.White
\t\t\t\tend
\t\t\t\tbtn.BackgroundColor3 = C.AntiqueGold
\t\t\t\tbtn.TextColor3 = C.Charcoal
\t\t\tend)
\t\tend
\tend

\tUI.Question.Gui.Enabled = true
end

UI.Question.CloseBtn.MouseButton1Click:Connect(function()
\tUI.Question.Gui.Enabled = false
end)

UI.Question.SubmitBtn.MouseButton1Click:Connect(function()
\tif currentQuestionLevel == nil then return end
\tlocal res = SubmitAnswerRF:InvokeServer(currentQuestionLevel, currentAnswerValue)
\tif res and res.Success then
\t\tUI.Question.Feedback.TextColor3 = C.SuccessGreen
\t\tUI.Question.Feedback.Text = res.Message
\t\tUI.Question.SubmitBtn.Visible = false
\t\tplayOptionalSound(GameConfig.AudioIds.CorrectAnswer, false)
\t\ttask.delay(1.3, function()
\t\t\tUI.Question.Gui.Enabled = false
\t\tend)
\telse
\t\tUI.Question.Feedback.TextColor3 = C.WarningRed
\t\tUI.Question.Feedback.Text = (res and res.Message) or "Incorrect answer."
\t\tplayOptionalSound(GameConfig.AudioIds.IncorrectAnswer, false)
\tend
end)

InteractObjectRE.OnClientEvent:Connect(function(action, payload)
\tif action == "OpenQuestion" then
\t\topenQuestionModal(payload)
\tend
end)

-- 18 Envelopes Collection & Reading UI
local function refreshEnvelopeGrid()
\tfor _, child in ipairs(UI.LetterCollection.Grid:GetChildren()) do
\t\tif child:IsA("TextButton") then child:Destroy() end
\tend

\tlocal openedLookup = {}
\tfor _, idx in ipairs(currentState.OpenedEnvelopes or {}) do
\t\topenedLookup[idx] = true
\tend

\tUI.LetterCollection.Counter.Text = string.format("LETTERS DISCOVERED: %d/%d", currentState.DiscoveredCount or 0, LetterConfig.TotalEnvelopes)

\tfor i = 1, LetterConfig.TotalEnvelopes do
\t\tlocal isOpened = openedLookup[i] == true
\t\tlocal btn = Instance.new("TextButton")
\t\tbtn.Text = string.format("ENVELOPE\\n%02d\\n%s", i, if isOpened then "[OPENED]" else "[SEALED]")
\t\tbtn.BackgroundColor3 = if isOpened then C.DarkBlue else C.PaperBeige
\t\tbtn.TextColor3 = if isOpened then C.AntiqueGold else C.Charcoal
\t\tbtn.Font = Enum.Font.GothamBold
\t\tbtn.TextSize = 13
\t\tbtn.Parent = UI.LetterCollection.Grid
\t\tlocal c = Instance.new("UICorner") c.CornerRadius = UDim.new(0, 8) c.Parent = btn

\t\tbtn.MouseButton1Click:Connect(function()
\t\t\tOpenEnvelopeRE:FireServer(i)
\t\tend)
\tend
end

OpenCrateRE.OnClientEvent:Connect(function()
\trefreshEnvelopeGrid()
\tUI.LetterCollection.Gui.Enabled = true
end)

UI.LetterCollection.CloseBtn.MouseButton1Click:Connect(function()
\tUI.LetterCollection.Gui.Enabled = false
end)

OpenEnvelopeRE.OnClientEvent:Connect(function(result)
\tif not result or not result.Letter then return end
\tcurrentLetterIndex = result.Index
\tUI.LetterCollection.Gui.Enabled = false
\tUI.LetterReading.FriendHeading.Text = string.format("Envelope %02d — From %s", result.Index, tostring(result.Letter.FriendName))
\tUI.LetterReading.Content.Text = tostring(result.Letter.LetterContent)
\tUI.LetterReading.Gui.Enabled = true
\tplayOptionalSound(GameConfig.AudioIds.EnvelopeOpen, false)
end)

UI.LetterReading.CloseBtn.MouseButton1Click:Connect(function()
\tUI.LetterReading.Gui.Enabled = false
\trefreshEnvelopeGrid()
\tUI.LetterCollection.Gui.Enabled = true
end)

UI.LetterReading.PrevBtn.MouseButton1Click:Connect(function()
\tlocal prevIdx = if currentLetterIndex <= 1 then LetterConfig.TotalEnvelopes else currentLetterIndex - 1
\tOpenEnvelopeRE:FireServer(prevIdx)
end)

UI.LetterReading.NextBtn.MouseButton1Click:Connect(function()
\tlocal nextIdx = if currentLetterIndex >= LetterConfig.TotalEnvelopes then 1 else currentLetterIndex + 1
\tOpenEnvelopeRE:FireServer(nextIdx)
end)

-- Birthday Reveal Sequence
BirthdayRevealRE.OnClientEvent:Connect(function(phase, data)
\tlocal fb = UI.FinalBirthday
\tfb.Gui.Enabled = true
\tif phase == "StartFade" then
\t\tUI.LetterReading.Gui.Enabled = false
\t\tUI.LetterCollection.Gui.Enabled = false
\t\tplayOptionalSound(GameConfig.AudioIds.SuspenseChime, false)
\t\tTweenService:Create(fb.FadeOverlay, TweenInfo.new(1.5), { BackgroundTransparency = 0 }):Play()
\t\tTweenService:Create(fb.SecretText, TweenInfo.new(1.2), { TextTransparency = 0 }):Play()
\telseif phase == "ShowCelebration" then
\t\tfb.Title.Text = "HAPPY BIRTHDAY, " .. tostring(data.BirthdayGirlName) .. "!"
\t\tfb.Message.Text = tostring(data.PersonalMessage)
\t\tTweenService:Create(fb.SecretText, TweenInfo.new(0.8), { TextTransparency = 1 }):Play()
\t\tTweenService:Create(fb.FadeOverlay, TweenInfo.new(1.8), { BackgroundTransparency = 1 }):Play()
\t\tfb.Banner.Visible = true
\t\tplayOptionalSound(GameConfig.AudioIds.CelebrationMusic, true)
\tend
end)

UI.FinalBirthday.RevisitBtn.MouseButton1Click:Connect(function()
\trefreshEnvelopeGrid()
\tUI.LetterCollection.Gui.Enabled = true
end)

-- Sync State & HUD
StateSyncRE.OnClientEvent:Connect(function(state)
\tcurrentState = state
\tlocal lvl = state.UnlockedLevel or 0
\tlocal meta = GameConfig.Levels[lvl]
\tif meta then
\t\tUI.HUD.LevelLabel.Text = string.format("Level %d: %s", lvl, meta.Name)
\t\tUI.HUD.ObjectiveLabel.Text = meta.Objective
\tend
\tlocal invCount = #(state.Inventory or {})
\tUI.HUD.EvidenceLabel.Text = string.format("Evidence: %d  |  Press [E] to interact", invCount)
\tif UI.LetterCollection.Gui.Enabled then
\t\trefreshEnvelopeGrid()
\tend
end)

playOptionalSound(GameConfig.AudioIds.AmbientRain, true)
`;

export function buildRobloxScripts(birthdayConfig: BirthdayConfig): RobloxScriptFile[] {
  return [
    {
      id: 'command-bar-builder',
      name: '00_BuildCaseFile009.commandbar.luau',
      studioPath: 'Roblox Studio -> View -> Command Bar (Run Once)',
      scriptType: 'CommandBar',
      summary: 'Automatically builds all 7 Workspace stages, checkpoints, obstacles, interactive objects, the single central crate with 18 envelopes, hidden BirthdayAssets, and ReplicatedStorage remotes.',
      code: COMMAND_BAR_BUILDER,
    },
    {
      id: 'game-config',
      name: 'GameConfig.luau',
      studioPath: 'ReplicatedStorage/Modules/GameConfig (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Core color palette, Studio-safe DataStore toggle, level objectives, and optional audio asset IDs.',
      code: GAME_CONFIG_LUAU,
    },
    {
      id: 'question-config',
      name: 'QuestionConfig.luau',
      studioPath: 'ReplicatedStorage/Modules/QuestionConfig (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Client-safe metadata for Q1–Q6 (prompts, options, MOMO hint, feedback). Zero answer leaks.',
      code: QUESTION_CONFIG_LUAU,
    },
    {
      id: 'letter-config',
      name: 'LetterConfig.luau',
      studioPath: 'ReplicatedStorage/Modules/LetterConfig (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Configurable Birthday Girl name, personal message, and all 18 individual friend letters (live-synced with your editor).',
      code: generateLetterConfigLuau(birthdayConfig),
    },
    {
      id: 'dialogue-config',
      name: 'DialogueConfig.luau',
      studioPath: 'ReplicatedStorage/Modules/DialogueConfig (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Exact confidential dispatch dialogue and clue inspection descriptions across Levels 0–5.',
      code: DIALOGUE_CONFIG_LUAU,
    },
    {
      id: 'question-answers',
      name: 'QuestionAnswers.luau',
      studioPath: 'ServerScriptService/QuestionAnswers (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Server-only authoritative answer verification for Q1 (0912), Q2 (YES), Q3 (Missing you), Q4 (Arjun), Q5 (YES), and Q6 (UNMUT).',
      code: QUESTION_ANSWERS_LUAU,
    },
    {
      id: 'inventory-manager',
      name: 'InventoryManager.luau',
      studioPath: 'ServerScriptService/InventoryManager (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Tracks collected keys, photos, documents, and evidence per player without duplicate rewards.',
      code: INVENTORY_MANAGER_LUAU,
    },
    {
      id: 'level-manager',
      name: 'LevelManager.luau',
      studioPath: 'ServerScriptService/LevelManager (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Handles sequential checkpoint teleportation, Mansion moving platform, and Level 5 laser hazard resets.',
      code: LEVEL_MANAGER_LUAU,
    },
    {
      id: 'puzzle-manager',
      name: 'PuzzleManager.luau',
      studioPath: 'ServerScriptService/PuzzleManager (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Validates stage clues and puzzles before allowing a player to open that level’s Question Terminal.',
      code: PUZZLE_MANAGER_LUAU,
    },
    {
      id: 'envelope-manager',
      name: 'EnvelopeManager.luau',
      studioPath: 'ServerScriptService/EnvelopeManager (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Opens the single central wooden crate, tracks all 18 envelopes (revisiting allowed), and triggers the final reveal at 18/18.',
      code: ENVELOPE_MANAGER_LUAU,
    },
    {
      id: 'birthday-reveal-manager',
      name: 'BirthdayRevealManager.luau',
      studioPath: 'ServerScriptService/BirthdayRevealManager (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Coordinates fade-to-black, unhides BirthdayAssets, enables confetti/lights, and displays the birthday message.',
      code: BIRTHDAY_REVEAL_LUAU,
    },
    {
      id: 'game-manager',
      name: 'GameManager.server.luau',
      studioPath: 'ServerScriptService/GameManager (Script)',
      scriptType: 'Script',
      summary: 'Main server coordinator: enforces single-player session, safe DataStore persistence, ProximityPrompt triggers, and Remote handlers.',
      code: GAME_MANAGER_LUAU,
    },
    {
      id: 'ui-builder',
      name: 'UIBuilder.luau',
      studioPath: 'StarterPlayer/StarterPlayerScripts/UIBuilder (ModuleScript)',
      scriptType: 'ModuleScript',
      summary: 'Builds DetectiveHUD, DialogueUI, QuestionUI, InventoryUI, LetterCollectionUI, LetterReadingUI, and FinalBirthdayUI automatically.',
      code: UI_BUILDER_LUAU,
    },
    {
      id: 'interaction-controller',
      name: 'InteractionController.client.luau',
      studioPath: 'StarterPlayer/StarterPlayerScripts/InteractionController (LocalScript)',
      scriptType: 'LocalScript',
      summary: 'Manages ProximityPrompt styling and optional sound feedback on E-key interactions.',
      code: INTERACTION_CONTROLLER_LUAU,
    },
    {
      id: 'client-controller',
      name: 'ClientController.client.luau',
      studioPath: 'StarterPlayer/StarterPlayerScripts/ClientController (LocalScript)',
      scriptType: 'LocalScript',
      summary: 'Connects all 7 UIs, 4 QuestionUI modes, 18-envelope parchment reader, and the Birthday Reveal sequence.',
      code: CLIENT_CONTROLLER_LUAU,
    },
  ];
}
