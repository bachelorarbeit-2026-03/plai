extends Camera2D

# External
@export_category("References")
@export var player : CharacterBody2D

@export_group("Shake")
@export var shake_strength: float = 4.0
@export var shake_decay: float = 20.0
@export var hard_landing_threshold: float = 800.0
@export var hard_landing_shake_scale: float = 3.0

@export_group("Zoom")
var base_zoom: Vector2
@export var zoom_speed: float = 8.0
@export var fall_velocity_threshold: float = 1000.0
@export var coin_zoom_scale: float = 0.95
@export var coin_zoom_duration: float = 0.1
@export var game_over_zoom_scale: float = 1.4
@export var game_over_zoom_duration: float = 0.8

# Internal variables
var shake_amount: float = 0.0
var zoom_target: Vector2
var rotation_amount: float = 0.0  # This is in radians internally
var last_velocity_y: float = 0.0

func _ready() -> void:
	base_zoom = zoom
	zoom_target = zoom

	# Connect to GameManager signals
	if GameManager:
		GameManager.coins_changed.connect(_on_coin_collected)
		GameManager.game_over_triggered.connect(_on_game_over)

func _process(delta: float) -> void:
	# Hard landing shake and rotation
	if player.is_on_floor() and last_velocity_y > hard_landing_threshold:
		var impact = last_velocity_y / hard_landing_threshold
		shake_amount = impact * hard_landing_shake_scale

	last_velocity_y = player.velocity.y

	# Apply shake
	if shake_amount > 0:
		offset = Vector2(
			randf_range(-shake_amount, shake_amount),
			randf_range(-shake_amount, shake_amount)
		)
		shake_amount = max(shake_amount - shake_decay * delta, 0)
	else:
		offset = Vector2.ZERO

	# Smooth zoom
	zoom = zoom.lerp(zoom_target, zoom_speed * delta)

func _on_coin_collected(coins: int) -> void:
	# Zoom pulse with anticipation and slight shake
	var tween = create_tween().set_parallel(true)
	tween.tween_property(self, "zoom", base_zoom * coin_zoom_scale, coin_zoom_duration).set_ease(Tween.EASE_OUT)
	tween.tween_property(self, "zoom", base_zoom, coin_zoom_duration).set_delay(coin_zoom_duration).set_ease(Tween.EASE_IN)
	shake_amount = shake_strength * 0.2

func _on_game_over() -> void:
	# Dramatic slowmo zoom, shake, and tilt
	shake_amount = shake_strength

	var tween = create_tween()
	tween.tween_property(self, "zoom", base_zoom * game_over_zoom_scale, game_over_zoom_duration).set_ease(Tween.EASE_OUT)
