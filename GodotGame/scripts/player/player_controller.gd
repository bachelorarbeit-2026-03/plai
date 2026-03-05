extends CharacterBody2D

const SPEED = 150.0
const JUMP_VELOCITY = -780.0
const MAX_PLAYER_SIZE = Vector2(60, 60)

@export var sprite: Sprite2D
@export var collision_shape: CollisionShape2D

@export var jump_count: int = 2
@export var distance_per_point: float = 10.0
var last_distance: float = 0.0

# State textures
var default_texture: Texture2D
var jumping_texture: Texture2D
var falling_texture: Texture2D
var current_state: String = "default"
var state_tween: Tween = null

# Animation settings
const SQUASH_SCALE = Vector2(1.2, 0.8)  # Wider and shorter
const STRETCH_SCALE = Vector2(0.8, 1.2)  # Narrower and taller
const TRANSITION_DURATION = 0.15  # How long the bounce takes

func _ready():
	# Wait for assets to be loaded before applying texture
	if AssetLoader.is_loaded:
		apply_texture()
	else:
		AssetLoader.assets_loaded.connect(apply_texture)

func _physics_process(delta: float) -> void:
	# Don't process when game is over
	if GameManager.is_game_over():
		return

	if not is_on_floor():
		velocity += get_gravity() * delta

	if Input.is_action_just_pressed("jump") and jump_count > 0:
		velocity.y = JUMP_VELOCITY
		jump_count -= 1

	# Reset jumps when on floor
	if is_on_floor() and not Input.is_action_just_pressed("jump"):
		jump_count = 2

	# Always move right
	velocity.x = SPEED

	# Distance points
	var current_distance = global_position.x
	if current_distance >= last_distance + distance_per_point:
		var points = int((current_distance - last_distance) / distance_per_point)
		GameManager.add_score(points)
		last_distance = current_distance

	move_and_slide()

	# Update sprite based on velocity
	update_player_state()

	# Check if player fell off screen
	if global_position.y > 500:
		GameManager.trigger_game_over()

func apply_texture():
	# Load all player state textures
	default_texture = AssetLoader.get_texture("player")
	jumping_texture = AssetLoader.get_texture("player_jumped")
	falling_texture = AssetLoader.get_texture("player_falling")

	if default_texture and sprite:
		sprite.texture = default_texture
		var final_size = AssetUtils.scale_sprite_maintain_aspect(sprite, MAX_PLAYER_SIZE)

		# Use cached collision shape (much faster!)
		var cached_shape = AssetLoader.get_collision_shape("player")
		if cached_shape:
			AssetUtils.apply_cached_collision_shape(collision_shape, cached_shape, sprite.scale)
			print("[Player] Applied cached collision shape")
		else:
			push_warning("[Player] No cached collision shape, generating on the fly")
			AssetUtils.create_convex_collision_from_sprite(sprite, collision_shape, 128, 2.0)

		print("[Player] Texture applied! Size: ", final_size)

		# Log state texture availability
		if jumping_texture:
			print("[Player] Jumping texture loaded")
		if falling_texture:
			print("[Player] Falling texture loaded")
	else:
		push_warning("[Player] No texture found, using default")

func update_player_state():
	if not sprite:
		return

	var new_state = "default"

	# Determine state based on velocity.y
	if velocity.y < 0:  # Moving upward (jumping)
		new_state = "jumping"
	elif velocity.y > 0 and not is_on_floor():  # Moving downward (falling)
		new_state = "falling"
	else:  # On ground or no vertical movement
		new_state = "default"

	# Only change texture if state changed
	if new_state != current_state:
		var old_state = current_state
		current_state = new_state
		var new_texture: Texture2D = null

		match current_state:
			"jumping":
				new_texture = jumping_texture if jumping_texture else default_texture
			"falling":
				new_texture = falling_texture if falling_texture else default_texture
			"default":
				new_texture = default_texture

		if new_texture and sprite.texture != new_texture:
			# Cancel any existing transition
			if state_tween:
				state_tween.kill()

			# Change texture
			sprite.texture = new_texture
			# Rescale to maintain consistent size across all states
			AssetUtils.scale_sprite_maintain_aspect(sprite, MAX_PLAYER_SIZE)
			var target_scale = sprite.scale

			# Apply squash and stretch animation based on transition
			state_tween = create_tween()
			state_tween.set_ease(Tween.EASE_OUT)
			state_tween.set_trans(Tween.TRANS_BACK)

			match current_state:
				"jumping":
					# Jump: squash down, then stretch up
					sprite.scale = target_scale * SQUASH_SCALE
					state_tween.tween_property(sprite, "scale", target_scale * STRETCH_SCALE, TRANSITION_DURATION * 0.5)
					state_tween.tween_property(sprite, "scale", target_scale, TRANSITION_DURATION * 0.5)
				"falling":
					# Fall: stretch up first, then return to normal
					sprite.scale = target_scale * STRETCH_SCALE
					state_tween.tween_property(sprite, "scale", target_scale, TRANSITION_DURATION)
				"default":
					# Landing: squash down, then bounce back
					if old_state == "falling":
						sprite.scale = target_scale * SQUASH_SCALE
						state_tween.tween_property(sprite, "scale", target_scale, TRANSITION_DURATION)
					else:
						# From jumping to default (shouldn't happen often)
						sprite.scale = target_scale
