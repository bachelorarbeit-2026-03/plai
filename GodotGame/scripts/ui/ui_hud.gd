extends CanvasLayer

@export var score_label: Label
@export var coins_label: Label
@export var coin_icon: TextureRect


@export var game_over_panel: Control
@export var final_score_label: Label
@export var final_coins_label: Label
@export var final_coin_icon: TextureRect
@export var high_score_label: Label
@export var tap_hint_node: Control
@export var tap_sprite_sheet: AnimatedSprite2D

@export var jumps_icon_01: TextureRect
@export var jumps_icon_02: TextureRect
var player : CharacterBody2D

func _ready():
	player = get_tree().get_first_node_in_group("player")

	# Connect to GameManager signals
	if GameManager:
		GameManager.score_changed.connect(_on_score_changed)
		GameManager.coins_changed.connect(_on_coins_changed)
		GameManager.game_over_triggered.connect(_on_game_over)

	# Hide game over panel
	game_over_panel.visible = false

	# Wait for assets to be loaded before applying icon textures
	if AssetLoader.is_loaded:
		apply_icon_textures()
	else:
		AssetLoader.assets_loaded.connect(apply_icon_textures)

	# Tap hint
	await get_tree().create_timer(5.0).timeout
	var tween = create_tween()
	tween.tween_property(tap_hint_node, "modulate:a", 0.0, 0.5).set_ease(Tween.EASE_OUT)

func _process(delta: float) -> void:
	if not player:
		return

	match player.jump_count:
		2:
			jumps_icon_01.visible = true
			jumps_icon_02.visible = true
		1:
			jumps_icon_01.visible= true
			jumps_icon_02.visible = false
		0:
			jumps_icon_01.visible = false
			jumps_icon_02.visible = false

func _on_score_changed(new_score: int):
	score_label.text = str(new_score)

func _on_coins_changed(new_coins: int):
	coins_label.text = " x " + str(new_coins)

func _on_game_over():
	# Show game over panel
	game_over_panel.visible = true

	# Update final score
	final_score_label.text = "Score: " + str(GameManager.get_score())
	final_coins_label.text = " x " + str(GameManager.coins)
	high_score_label.text = "High Score: " + str(GameManager.get_high_score())

func apply_icon_textures():
	var player_texture = AssetLoader.get_texture("player")

	if player_texture:
		if jumps_icon_01:
			jumps_icon_01.texture = player_texture
		if jumps_icon_02:
			jumps_icon_02.texture = player_texture
	else:
		push_warning("[UI_HUD] Player texture not found, icons will use default")

	var collectable_texture = AssetLoader.get_texture("collectable")

	if collectable_texture:
		if coin_icon:
			coin_icon.texture = collectable_texture
		if final_coin_icon:
			final_coin_icon.texture = collectable_texture
	else:
		push_warning("[UI_HUD] Collectable texture not found, icons will use default")



# tap anywhere to restart
func _input(event):
	if GameManager.is_game_over():
		if event.is_action_pressed("jump"):
			GameManager.restart_game()
