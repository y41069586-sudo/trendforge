--!strict
local Boot =
	require(game:GetService("ReplicatedStorage"):WaitForChild("Trendforge"):WaitForChild("Boot") :: ModuleScript) :: any
Boot.run("server", assert(script.Parent, "Missing runtime parent"):WaitForChild("Systems"))
