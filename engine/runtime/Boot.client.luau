--!strict
local Boot =
	require(game:GetService("ReplicatedStorage"):WaitForChild("Trendforge"):WaitForChild("Boot") :: ModuleScript) :: any
Boot.run("client", assert(script.Parent, "Missing runtime parent"):WaitForChild("Systems"))
