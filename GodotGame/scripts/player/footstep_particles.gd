extends CPUParticles2D

## Footstep particles that adapt to the platform color beneath the player

@export var player: CharacterBody2D
@export var sample_raycast: RayCast2D

# Particle settings
const EMIT_RATE = 30.0  # Particles per second when running
const RAYCAST_LENGTH = 30.0  # How far down to check for platforms

# Color sampling settings
const SAMPLE_WIDTH = 10  # How many pixels wide to sample
const SAMPLE_Y_INTERVAL = 5  # Sample every Nth pixel vertically
const ALPHA_THRESHOLD = 0.1  # Ignore pixels with alpha below this value

var last_platform_color := Color.SADDLE_BROWN
var is_running := false

func _ready():
	# Load rectangular particle texture
	var particle_texture = load("res://assets/default_assets/particle_rect.png")
	if particle_texture:
		texture = particle_texture

	# Configure particle properties
	emitting = false
	amount = 16
	lifetime = 1.0
	one_shot = false
	explosiveness = 0.0
	randomness = 0.2

	# Emission shape - emit from player's feet position
	emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	emission_rect_extents = Vector2(15.0, 0)

	# Direction - particles go sideways and slightly down
	direction = Vector2(-1, -1)
	spread = 30.0

	# Movement
	gravity = Vector2(0, 400)
	initial_velocity_min = 20.0
	initial_velocity_max = 50.0

	# Appearance
	scale_amount_min = 1.0
	scale_amount_max = 3.0
	color = last_platform_color

func _physics_process(_delta: float):
	if not player: return

	# Check if player is running (on floor and moving horizontally)
	var on_floor = player.is_on_floor()
	var moving = abs(player.velocity.x) > 1.0
	is_running = on_floor and moving

	# Emit particles when running
	emitting = is_running

	# Sample platform color when on floor
	if on_floor and sample_raycast:
		sample_platform_color()

func sample_platform_color():
	if not sample_raycast.is_colliding():
		return

	var collider = sample_raycast.get_collider()
	if not collider:
		return

	# Check if the collider is a platform (StaticBody2D with a Sprite2D child)
	var platform_sprite: Sprite2D = null

	# Look for Sprite2D in the platform's children
	for child in collider.get_children():
		if child is Sprite2D:
			platform_sprite = child
			break

	if not platform_sprite or not platform_sprite.texture:
		return

	# Get the texture and sample its color
	var platform_texture = platform_sprite.texture
	if not platform_texture is Texture2D:
		return

	# Get the collision point in world space
	var collision_point = sample_raycast.get_collision_point()

	# Convert to platform's local space
	var local_point = platform_sprite.to_local(collision_point)

	# Convert to texture coordinates
	var texture_size = platform_texture.get_size()
	var sprite_size = platform_sprite.texture.get_size()

	# Account for sprite scaling and centering
	var sprite_scale = platform_sprite.scale
	var centered_offset = sprite_size / 2.0

	# Calculate texture coordinate
	var tex_x = (local_point.x / sprite_scale.x) + centered_offset.x

	# Clamp X to texture bounds
	tex_x = clamp(tex_x, 0, texture_size.x - 1)

	# Get the image from texture
	var image = platform_texture.get_image()
	if not image:
		return

	# Sample multiple pixels both horizontally and vertically, skipping transparent pixels
	var sampled_colors: Array[Color] = []
	var sample_start_x = max(0, tex_x - SAMPLE_WIDTH / 2.0)
	var sample_end_x = min(texture_size.x - 1, tex_x + SAMPLE_WIDTH / 2.0)

	# Sample every SAMPLE_Y_INTERVAL pixels vertically across the entire texture height
	for y in range(0, int(texture_size.y), SAMPLE_Y_INTERVAL):
		for x in range(int(sample_start_x), int(sample_end_x) + 1):
			var pixel_color = image.get_pixel(x, y)

			# Only include non-transparent pixels
			if pixel_color.a >= ALPHA_THRESHOLD:
				sampled_colors.append(pixel_color)

	# Calculate average color from non-transparent pixels
	if sampled_colors.size() > 0:
		var avg_color = Color.BLACK
		for c in sampled_colors:
			avg_color += c
		avg_color /= sampled_colors.size()

		# Brighten the color slightly for better visibility
		avg_color = avg_color.lightened(0.2)

		# Smoothly transition to new color
		last_platform_color = last_platform_color.lerp(avg_color, 0.3)
		color = last_platform_color
