extends Area2D

@export var sprite : Sprite2D
@export var collision = CollisionShape2D

var coin_size: float = 30.0
var collected: bool = false
var texture_loaded: bool = false

func _ready():
	body_entered.connect(_on_body_entered)

	# Wait for assets to be loaded before applying texture
	if AssetLoader.is_loaded:
		apply_texture()
	else:
		AssetLoader.assets_loaded.connect(apply_texture)

func setup(size: float):
	coin_size = size

	# Apply sizing with current texture
	apply_sizing()

	# Update collision shape to rectangle (matches texture size)
	if collision and sprite and sprite.texture:
		var texture_size = Vector2(sprite.texture.get_image().get_size())
		var scaled_size = texture_size * sprite.scale
		var rect_shape = RectangleShape2D.new()
		rect_shape.size = scaled_size
		collision.shape = rect_shape

func apply_texture():
	var texture = AssetLoader.get_texture("collectable")

	if texture and sprite:
		sprite.texture = texture
		texture_loaded = true
		apply_sizing()

		# Use simple rectangle collision for collectables (keep it simple)
		if collision:
			var texture_size = Vector2(texture.get_image().get_size())
			var scaled_size = texture_size * sprite.scale
			var rect_shape = RectangleShape2D.new()
			rect_shape.size = scaled_size
			collision.shape = rect_shape
	elif sprite and sprite.texture:
		# Use default texture if AssetLoader hasn't loaded yet
		texture_loaded = true
		apply_sizing()

func apply_sizing():
	if sprite and sprite.texture:
		var texture_size = sprite.texture.get_size()
		var scale_factor = coin_size / texture_size.x
		sprite.scale = Vector2(scale_factor, scale_factor)

func _on_body_entered(body):
	if collected:
		return

	if body.is_in_group("player"):
		collected = true
		GameManager.add_coin()
		GameManager.add_score(10)
		queue_free()
