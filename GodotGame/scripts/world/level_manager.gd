extends Node2D

@export_category("References")
@export var player: CharacterBody2D
@export var platform_scene: PackedScene
@export var coin_scene: PackedScene
@export var enemy_scene: PackedScene

@export_group("Spawn Settings")
@export var spawn_distance: float = 600.0
@export var cleanup_distance: float = 300.0
@export var base_platform_gap: float = 180.0
@export var random_platform_gap: float = 120.0

@export_group("Vertical Settings")
@export var platform_y_variation: float = 120.0
@export var base_y: float = 0.0

@export_group("Object Spacing")
@export var base_enemy_gap: float = 300.0
@export var random_enemy_gap: float = 250.0
@export var base_coin_gap: float = 280.0
@export var random_coin_gap: float = 150.0

@export_group("Platform Size")
@export var base_platform_width: float = 100.0
@export var random_platform_width: float = 100.0
@export var platform_height: float = 20.0

# Tracking
var active_platforms: Array = []
var active_enemies: Array = []
var active_coins: Array = []
var last_platform_x: float = 0.0
var last_enemy_x: float = 600.0
var last_coin_x: float = 400.0

func _ready():
	# Wait for assets to be loaded before spawning anything
	if AssetLoader.is_loaded:
		spawn_start_platform()
	else:
		AssetLoader.assets_loaded.connect(spawn_start_platform)

func _process(_delta: float):
	var player_x = player.global_position.x

	# Spawn platforms, enemies & coins
	while last_platform_x < player_x + spawn_distance:
		spawn_platform()
	while last_enemy_x < player_x + spawn_distance:
		spawn_enemy()
	while last_coin_x < player_x + spawn_distance:
		spawn_coin()

	cleanup_old_objects(player_x)

func spawn_start_platform():
	# Spawn a guaranteed starting platform directly below the player
	var platform_y = base_y + 70  # Below the player
	var platform_x = player.global_position.x + 30
	var width = 150.0  # Wide enough to be safe
	var height = platform_height

	# Use platform1 for consistency
	var platform_type = "platform1"

	var platform = platform_scene.instantiate()
	add_child(platform)
	platform.global_position = Vector2(platform_x, platform_y)

	if platform.has_method("setup"):
		platform.setup(width, height, null, platform_type)

	active_platforms.append(platform)
	# Set last_platform_x to start platform position so next platforms spawn with proper spacing
	# Next platform will spawn at minimum: platform_x + base_platform_gap (180px from start platform center)
	last_platform_x = platform_x

func spawn_platform():
	var gap = base_platform_gap + randf() * random_platform_gap
	var x_pos = last_platform_x + gap
	var y_pos = base_y + randf() * platform_y_variation - platform_y_variation / 2
	var width = base_platform_width + randf() * random_platform_width
	var height = platform_height

	# Randomly choose between platform1 and platform2
	var platform_type = "platform1" if randf() < 0.5 else "platform2"

	var platform = platform_scene.instantiate()
	add_child(platform)
	platform.global_position = Vector2(x_pos, y_pos)

	if platform.has_method("setup"):
		platform.setup(width, height, null, platform_type)

	active_platforms.append(platform)
	last_platform_x = x_pos

## Improve spawns here later, only spawn on platforms or make another enemy that can fly etc...
func spawn_enemy():
	var gap = base_enemy_gap + randf() * random_enemy_gap
	var x_pos = last_enemy_x + gap
	var y_pos = base_y - 40

	var enemy = enemy_scene.instantiate()
	add_child(enemy)
	enemy.global_position = Vector2(x_pos, y_pos)

	if enemy.has_method("setup"):
		enemy.setup(30.0, 40.0)

	active_enemies.append(enemy)
	last_enemy_x = x_pos

func spawn_coin():
	var gap = base_coin_gap + randf() * random_coin_gap
	var x_pos = last_coin_x + gap
	var y_pos = base_y - 100 - randf() * 150

	var coin = coin_scene.instantiate()
	add_child(coin)
	coin.global_position = Vector2(x_pos, y_pos)

	if coin.has_method("setup"):
		coin.setup(15.0)

	active_coins.append(coin)
	last_coin_x = x_pos

func cleanup_old_objects(player_x: float):
	var cleanup_x = player_x - cleanup_distance

	# Clean platforms
	for platform in active_platforms.duplicate():
		if is_instance_valid(platform) and platform.global_position.x < cleanup_x:
			active_platforms.erase(platform)
			platform.queue_free()

	# Clean enemies
	for enemy in active_enemies.duplicate():
		if is_instance_valid(enemy) and enemy.global_position.x < cleanup_x:
			active_enemies.erase(enemy)
			enemy.queue_free()

	# Clean coins
	for coin in active_coins.duplicate():
		if is_instance_valid(coin) and coin.global_position.x < cleanup_x:
			active_coins.erase(coin)
			coin.queue_free()
