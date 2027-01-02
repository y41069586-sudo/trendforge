--!strict
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/aircraft"]
	S.drive = ctx.systems["vehicle/car"]
	S.ease = ctx.shared["vehicle/car"].ease
	S.Landed = ctx.shared["core/signal"].new()
end
function S:Register(seat: Seat)
	-- The ground probe must not hit the plane's own wheels, wings or pilot.
	local probe = RaycastParams.new()
	probe.FilterType = Enum.RaycastFilterType.Exclude
	local airborne = false
	local previousY = 0
	S.drive:Drive(
		seat,
		function(
			v: { yaw: number, gas: number, turn: number, pitch: number, align: AlignOrientation, force: VectorForce },
			hands: { turn: number, gas: number, pitch: number },
			dt: number
		)
			-- An engine spools up, a wing follows the stick with a delay.
			v.gas = S.ease(v.gas, hands.gas, 0.7, dt)
			v.turn = S.ease(v.turn, hands.turn, 1.8, dt)
			v.pitch = S.ease(v.pitch, hands.pitch, 1.8, dt)
			local input = { gas = v.gas, turn = v.turn, pitch = v.pitch }
			local velocity = seat.AssemblyLinearVelocity
			local speed = math.max(0, seat.CFrame.LookVector:Dot(velocity))
			local ignore: { Instance } = {}
			for _, part in seat:GetConnectedParts(true) do
				table.insert(ignore, part)
			end
			local pilot = seat.Occupant
			if pilot and pilot.Parent then
				table.insert(ignore, pilot.Parent)
			end
			probe.FilterDescendantsInstances = ignore
			local ground = workspace:Raycast(seat.Position, Vector3.new(0, -4, 0), probe) ~= nil
			local lift, thrust = S.rules.forces(speed, input.gas, input.pitch, ground, S.cfg)
			local phase = S.rules.phase(speed, ground, velocity.Y, S.cfg)
			if ground and airborne then
				S.Landed:Fire(seat, math.abs(previousY) <= S.cfg.safeSink)
			end
			previousY = velocity.Y
			airborne = not ground
			seat:SetAttribute("Flight", phase)
			v.yaw -= input.turn * dt * math.min(1, speed / 20)
			local tilt = if ground and speed < S.cfg.takeoff then 0 else input.pitch * 0.23
			local bank = if ground then 0 else -input.turn * 0.4
			local heading = CFrame.Angles(0, v.yaw, 0)
			v.align.CFrame = heading * CFrame.Angles(tilt, 0, bank)
			local side = heading.RightVector
			v.force.Force = seat.AssemblyMass
				* (
					heading.LookVector * thrust
					- side * side:Dot(velocity) * 3
					+ Vector3.new(0, workspace.Gravity * lift - velocity.Y * 2, 0)
				)
		end
	)
end
return S
