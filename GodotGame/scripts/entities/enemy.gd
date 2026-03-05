extends Area2D

@export var sprite : Sprite2D
@export var collision = CollisionShape2D

var enemy_width: float = 40.0
var enemy_height: float = 40.0
var texture_loaded: bool = false

func _ready():
	body_entered.connect(_on_body_entered)

	# Wait for assets to be loaded before applying texture
	if AssetLoader.is_loaded:
		apply_texture()
	else:
		AssetLoader.assets_loaded.connect(apply_texture)

func setup(width: float, height: float):
	enemy_width = width
	enemy_height = height

	# Apply sizing with current texture
	apply_sizing()

	# Apply convex collision shape with the new scale
	var cached_shape = AssetLoader.get_collision_shape("enemy")
	if cached_shape:
		AssetUtils.apply_cached_collision_shape(collision, cached_shape, sprite.scale)
	else:
		# Fallback to rectangle if no cached shape
		if collision:
			var new_shape = RectangleShape2D.new()
			new_shape.size = Vector2(width, height)
			collision.shape = new_shape

func apply_texture():
	var texture = AssetLoader.get_texture("enemy")

	if texture and sprite:
		sprite.texture = texture
		texture_loaded = true
		apply_sizing()

		# Use cached collision shape (much faster!)
		var cached_shape = AssetLoader.get_collision_shape("enemy")
		if cached_shape:
			AssetUtils.apply_cached_collision_shape(collision, cached_shape, sprite.scale)
		else:
			push_warning("[Enemy] No cached collision shape, generating on the fly")
			AssetUtils.create_convex_collision_from_sprite(sprite, collision, 128, 2.0)
	elif sprite and sprite.texture:
		# Use default texture if AssetLoader hasn't loaded yet
		texture_loaded = true
		apply_sizing()

func apply_sizing():
	if sprite and sprite.texture:
		var max_size = Vector2(enemy_width, enemy_height)
		AssetUtils.scale_sprite_maintain_aspect(sprite, max_size)

func _on_body_entered(body):
	if body.is_in_group("player"):
		GameManager.trigger_game_over()
