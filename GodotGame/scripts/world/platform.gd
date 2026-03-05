extends StaticBody2D

@export var sprite : Sprite2D
@export var collision = CollisionShape2D

var platform_width: float = 150.0
var platform_height: float = 25.0
var platform_type: String = "platform1"  # platform1 or platform2

func _ready():
	# Wait for assets to be loaded before applying texture
	if AssetLoader.is_loaded:
		apply_texture()
	else:
		AssetLoader.assets_loaded.connect(apply_texture)

func setup(width: float, height: float, texture: Texture2D = null, type: String = "platform1"):
	platform_width = width
	platform_height = height
	platform_type = type

	# If custom texture provided (backward compatibility)
	if texture and sprite:
		sprite.texture = texture
		var texture_size = texture.get_size()
		sprite.scale.x = width / texture_size.x
		sprite.scale.y = height / texture_size.y
	else:
		# Apply texture from AssetLoader (already cached)
		apply_texture()

	# Apply cached collision data (density-based positioning to ignore outliers)
	var collision_data = AssetLoader.get_platform_collision_data(platform_type)

	if collision_data.has("offset") and collision_data.has("size") and collision and sprite:
		# Use cached collision data with proper scaling
		var cached_offset = collision_data["offset"]
		var cached_size = collision_data["size"]

		# Apply sprite scale to collision data
		var scaled_offset = cached_offset * sprite.scale
		var scaled_size = cached_size * sprite.scale

		# Create rectangle shape with density-based size
		var new_shape = RectangleShape2D.new()
		new_shape.size = scaled_size
		collision.shape = new_shape
		collision.position = scaled_offset

		print("[Platform] Using cached collision: size=", scaled_size, " offset=", scaled_offset)
	elif collision:
		# Fallback to simple rectangle if no cached data
		var new_shape = RectangleShape2D.new()
		new_shape.size = Vector2(width, height)
		collision.shape = new_shape
		collision.position = Vector2.ZERO
		print("[Platform] Using fallback collision (no cached data)")

func apply_texture():
	var texture = AssetLoader.get_texture(platform_type)

	if texture and sprite:
		sprite.texture = texture
		var texture_size = texture.get_size()
		sprite.scale.x = platform_width / texture_size.x
		sprite.scale.y = platform_height / texture_size.y
	elif sprite and sprite.texture:
		# Use default texture
		var default_size = sprite.texture.get_size()
		sprite.scale.x = platform_width / default_size.x
		sprite.scale.y = platform_height / default_size.y

# Get platform bounds for collision detection
func get_bounds() -> Rect2:
	return Rect2(
		global_position.x - platform_width / 2,
		global_position.y - platform_height / 2,
		platform_width,
		platform_height
	)
