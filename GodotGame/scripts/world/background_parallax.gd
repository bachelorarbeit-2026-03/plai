extends ParallaxBackground

## Parallax background that swaps in the custom texture once loaded

@export var parallax_speed: float = 0.5  # 0.5 = scrolls at 50% of camera speed
@export var camera: Camera2D
@export var height_padding: float = 50.0  # Extra pixels of coverage above and below

var sprite: Sprite2D
var background_layer: ParallaxLayer
var texture_scale: float = 1.0  # Calculated dynamically based on camera bounds

func _ready():
	# Load default texture immediately
	setup_background_with_texture(load("uid://gfkq6x3ai6c8"))

	# Wait for AssetLoader to potentially replace with custom texture
	if AssetLoader.are_assets_ready():
		check_and_replace_texture()
	else:
		AssetLoader.assets_loaded.connect(check_and_replace_texture)

func check_and_replace_texture():
	var custom_texture = AssetLoader.get_texture("background")

	if custom_texture != null:
		print("[Background] Replacing default with custom background texture")
		# Replace the sprite's texture
		if sprite:
			sprite.texture = custom_texture
			# Recalculate scale to fit viewport height
			texture_scale = calculate_scale_for_texture(custom_texture)
			sprite.scale = Vector2(texture_scale, texture_scale)
			# Update mirroring based on new texture size
			if background_layer:
				background_layer.motion_mirroring = Vector2(custom_texture.get_width() * texture_scale, 0)
			# Reposition for new texture size - align with camera start
			var camera_start_x = 0
			if camera:
				camera_start_x = camera.global_position.x

			var viewport = get_viewport()
			var viewport_width = viewport.get_visible_rect().size.x
			var x_offset = (camera_start_x - viewport_width / 2) * (1.0 - parallax_speed)

			sprite.position = Vector2(x_offset, -(custom_texture.get_height() * texture_scale) / 2)
			print("[Background] Scaled to ", texture_scale, "x to cover viewport height")

func setup_background_with_texture(texture: Texture2D):
	if texture == null:
		print("[Background] ERROR: No texture provided!")
		return

	# Calculate scale to ensure background covers the viewport height
	texture_scale = calculate_scale_for_texture(texture)

	# Create ParallaxLayer
	background_layer = ParallaxLayer.new()
	background_layer.motion_scale = Vector2(parallax_speed, 1.0)  # Slower horizontal scroll, normal vertical
	background_layer.motion_mirroring = Vector2(texture.get_width() * texture_scale, 0)  # Repeat horizontally
	add_child(background_layer)

	# Create Sprite2D for the texture
	sprite = Sprite2D.new()
	sprite.texture = texture
	sprite.centered = false  # Position from top-left
	sprite.scale = Vector2(texture_scale, texture_scale)

	# Position sprite to align with camera start position
	# Get camera's starting X position to align background
	var camera_start_x = 0
	if camera:
		camera_start_x = camera.global_position.x

	# Get viewport width to calculate offset
	var viewport = get_viewport()
	var viewport_width = viewport.get_visible_rect().size.x

	# Offset to compensate for parallax at the starting camera position
	var x_offset = (camera_start_x - viewport_width / 2) * (1.0 - parallax_speed)

	sprite.position = Vector2(x_offset, -(texture.get_height() * texture_scale) / 2)

	background_layer.add_child(sprite)

	print("[Background] Default parallax background loaded (", texture.get_width(), "x", texture.get_height(), "), scaled to ", texture_scale, "x")

## Calculate scale so the texture covers the full camera range vertically
func calculate_scale_for_texture(texture: Texture2D) -> float:
	if texture == null:
		return 1.0

	var texture_height = texture.get_height()
	if texture_height == 0:
		return 1.0

	# Get the viewport size (the camera's visible area)
	var viewport = get_viewport()
	var viewport_size = viewport.get_visible_rect().size
	var viewport_height = viewport_size.y

	# Calculate the total vertical range the player could see:
	# The camera can move from limit_top to limit_bottom
	# At each position, the camera shows viewport_height pixels
	# So the total coverage needed is:
	# From (limit_top - viewport_height/2) to (limit_bottom + viewport_height/2)
	var camera_movement_range = camera.limit_bottom - camera.limit_top
	var total_required_height = camera_movement_range + viewport_height

	# Add padding to ensure we never see edges even with camera shake
	total_required_height += (height_padding * 2)

	var required_scale = total_required_height / texture_height

	# Ensure we never scale below 1.0 to maintain quality
	var final_scale = max(required_scale, 1.0)

	print("[Background] Viewport: ", viewport_height, "px, Camera range: ", camera_movement_range, "px, Total required: ", total_required_height, "px, Scale: ", final_scale, "x")
	return final_scale
