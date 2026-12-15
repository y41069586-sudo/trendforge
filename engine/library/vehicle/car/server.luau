--!strict
local S = {} :: any
local vehicles: { [Seat]: any } = {}
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/car"]
	local axis = { kind = "number", min = -1, max = 1 }
	ctx.systems["core/net"]:Bind("drive", { gas = axis, turn = axis, pitch = axis }, function(p: Player, d)
		local character = p.Character
		local h = character and character:FindFirstChildOfClass("Humanoid")
		local seat = h and h.SeatPart
		local car = seat and seat:IsA("Seat") and vehicles[seat]
		if not car or not seat or not seat:IsA("Seat") or seat.Occupant ~= h then
			return false
		end
		car.row = { driver = h, at = os.clock(), input = d }
		return true
	end)
end
function S:Drive(seat: Seat, step: any)
	assert(not vehicles[seat] and seat:CanSetNetworkOwnership(), "need a free, movable seat")
	seat:SetNetworkOwner(nil)
	local att = Instance.new("Attachment")
	att.Parent = seat
	local force = Instance.new("VectorForce")
	force.Attachment0 = att
	force.RelativeTo = Enum.ActuatorRelativeTo.World
	force.ApplyAtCenterOfMass = true
	force.Force = Vector3.zero
	force.Parent = seat
	local align = Instance.new("AlignOrientation")
	align.Mode = Enum.OrientationAlignmentMode.OneAttachment
	align.Attachment0 = att
	align.MaxTorque = 1e7
	align.Responsiveness = 12
	align.CFrame = seat.CFrame.Rotation
	align.Parent = seat
	seat:SetAttribute("Drive", true)
	local _, yaw = seat.CFrame:ToOrientation()
	vehicles[seat] = { step = step, force = force, align = align, yaw = yaw }
end
function S:Register(seat: Seat)
	S:Drive(
		seat,
		function(
			v: { yaw: number, align: AlignOrientation, force: VectorForce },
			input: { turn: number, gas: number, pitch: number },
			dt: number
		)
			local forward = CFrame.Angles(0, v.yaw, 0).LookVector
			local velocity = seat.AssemblyLinearVelocity
			local speed = velocity:Dot(forward)
			local accel, turn = S.rules.drive(speed, input.gas, input.turn, S.cfg)
			v.yaw += turn * dt
			v.align.CFrame = CFrame.Angles(0, v.yaw, 0)
			local side = Vector3.new(velocity.X, 0, velocity.Z) - forward * speed
			v.force.Force = seat.AssemblyMass * (forward * accel - side * 6)
		end
	)
end
function S:Start()
	while true do
		local dt = task.wait(0.05)
		for seat, v in vehicles do
			if not seat.Parent then
				vehicles[seat] = nil
				continue
			end
			if v.driver ~= seat.Occupant then
				v.driver = seat.Occupant
				if seat:CanSetNetworkOwnership() then
					seat:SetNetworkOwner(nil)
				end
			end
			v.step(v, S.rules.inputs(v.row, os.clock(), seat.Occupant), math.min(dt, 0.2))
		end
	end
end
return S
