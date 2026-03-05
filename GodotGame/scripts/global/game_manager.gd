extends Node

# Game state
var score: int = 0
var coins: int = 0
var game_over: bool = false
var high_score: int = 0
var is_restarting: bool = false  # Flag to skip loading screen on restart

# Debug settings
var show_collision_shapes: bool = false  # Set to true to always show collision shapes

# Music player
var music_player: AudioStreamPlayer = null

# Signals
signal score_changed(new_score: int)
signal coins_changed(new_coins: int)
signal game_over_triggered

func _ready():
	Engine.time_scale = 1.0
	load_high_score()
	_setup_music_player()

	# Enable collision shape debug drawing
	if show_collision_shapes:
		get_tree().debug_collisions_hint = true
		print("[GameManager] Collision shape debug enabled")

func _setup_music_player():
	# Only create if not already exists (persists across scene reloads)
	if music_player != null:
		return

	music_player = AudioStreamPlayer.new()
	music_player.name = "MusicPlayer"
	music_player.bus = "Master"
	music_player.volume_db = -5.0
	add_child(music_player)
	music_player.finished.connect(_on_music_finished)

func _on_music_finished():
	# Loop the background music
	if music_player and music_player.stream:
		music_player.play()

## Start playing background music (call this when game starts)
func start_music():
	if music_player and not music_player.playing:
		var music = AssetLoader.get_music()
		if music:
			music_player.stream = music
			music_player.play()

## Stop background music
func stop_music():
	if music_player and music_player.playing:
		music_player.stop()

func _input(event):
	# Toggle collision shape debug with F3 key
	if event is InputEventKey and event.pressed and event.keycode == KEY_F3:
		show_collision_shapes = !show_collision_shapes
		get_tree().debug_collisions_hint = show_collision_shapes
		print("[GameManager] Collision shapes debug: ", "ON" if show_collision_shapes else "OFF")

func add_score(points: int):
	score += points
	score_changed.emit(score)

func add_coin():
	coins += 1
	coins_changed.emit(coins)

func trigger_game_over():
	game_over = true

	# Slowmo fx
	Engine.time_scale = 0.3

	# Update high score
	if score > high_score:
		high_score = score
		save_high_score()

	game_over_triggered.emit()

func restart_game():
	Engine.time_scale = 1.0
	game_over = false
	score = 0
	coins = 0
	is_restarting = true  # Set flag to skip loading screen
	get_tree().reload_current_scene()

func load_high_score():
	# Web exports might not support FileAccess properly, wrap in try-catch
	if OS.has_feature("web"):
		print("[GameManager] Skipping file operations on web build")
		return

	if FileAccess.file_exists("user://highscore.save"):
		var file = FileAccess.open("user://highscore.save", FileAccess.READ)
		if file:
			high_score = file.get_32()
			file.close()
			print("[GameManager] Loaded high score: ", high_score)

func save_high_score():
	# Web exports might not support FileAccess properly
	if OS.has_feature("web"):
		print("[GameManager] Skipping file operations on web build")
		return

	var file = FileAccess.open("user://highscore.save", FileAccess.WRITE)
	if file:
		file.store_32(high_score)
		file.close()
		print("[GameManager] Saved high score: ", high_score)

# Getters
func get_score() -> int:
	return score
func get_coins() -> int:
	return coins
func get_high_score() -> int:
	return high_score
func is_game_over() -> bool:
	return game_over
