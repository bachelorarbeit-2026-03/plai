extends CanvasLayer

## LoadingScreen - Start game screen that waits for assets to load
## Shows start_wallpaper.png fullscreen and tap-to-start text

@onready var wallpaper_image: TextureRect = $WallpaperImage
@onready var start_label: Label = $CenterContainer/StartLabel
@onready var background: ColorRect = $ColorRect
@onready var center_container: CenterContainer = $CenterContainer

var assets_ready: bool = false
var fade_tween: Tween = null

func _ready():
	# Skip loading screen if game is restarting
	if GameManager.is_restarting:
		print("[LoadingScreen] Skipping loading screen (restart)")
		get_tree().paused = false  # Unpause immediately
		queue_free()  # Remove loading screen
		# Reset flag after this frame (after main.gd has checked it)
		GameManager.call_deferred("set", "is_restarting", false)
		# Ensure music is still playing on restart
		GameManager.start_music()
		return

	# Make sure we're on top of everything
	layer = 100

	# Start with visible screen
	show()

	# Setup label for loading state
	if start_label:
		start_label.text = "Loading..."
		start_label.add_theme_font_size_override("font_size", 32)
		start_label.add_theme_color_override("font_color", Color(0.5, 0.5, 0.5))  # Gray
		start_label.modulate.a = 0.0

	# Connect signals before the 1s timer
	if AssetLoader.is_loaded:
		print("[LoadingScreen] Assets already loaded, applying wallpaper now")
		_on_wallpaper_loaded()  # Apply wallpaper immediately
		_on_assets_loaded()
	else:
		print("[LoadingScreen] Waiting for assets to load...")
		# Wait for wallpaper to load first
		AssetLoader.wallpaper_loaded.connect(_on_wallpaper_loaded)

		# Wait for all assets to finish loading
		AssetLoader.assets_loaded.connect(_on_assets_loaded)

		# Also handle loading failure
		AssetLoader.loading_failed.connect(_on_loading_failed)

	# Fade in label after 1 second and start pulsing animation
	await get_tree().create_timer(1.0, true, false, true).timeout
	_start_loading_animation()

func _start_loading_animation():
	if start_label and not assets_ready:
		# Create pulsing fade animation
		fade_tween = create_tween()
		fade_tween.set_loops()
		fade_tween.set_process_mode(Tween.TWEEN_PROCESS_PHYSICS)  # Continue when paused
		fade_tween.tween_property(start_label, "modulate:a", 0.3, 1.5).from(1.0)
		fade_tween.tween_property(start_label, "modulate:a", 1.0, 1.5).from(0.3)

func _on_wallpaper_loaded():
	print("[LoadingScreen] Wallpaper texture loaded! Updating display...")

	# Load start_wallpaper.png from assets
	var wallpaper_texture = AssetLoader.get_texture("start_wallpaper")
	print("[LoadingScreen] Retrieved wallpaper texture: ", wallpaper_texture)
	print("[LoadingScreen] Wallpaper image node: ", wallpaper_image)

	if wallpaper_texture and wallpaper_image:
		wallpaper_image.texture = wallpaper_texture
		print("[LoadingScreen] Wallpaper updated with loaded texture")
	else:
		print("[LoadingScreen] Failed to update - texture or image node is null")

func _on_assets_loaded():
	print("[LoadingScreen] Assets loaded! Ready to start...")

	assets_ready = true

	# Stop the loading animation
	if fade_tween:
		fade_tween.kill()
		fade_tween = null

	# Update label to "Tap to start!" with bigger font and white color
	if start_label:
		start_label.text = "Tap to play!"
		start_label.add_theme_font_size_override("font_size", 48)
		start_label.add_theme_color_override("font_color", Color.WHITE)
		start_label.modulate.a = 1.0

func _input(event: InputEvent):
	# Only respond to input if assets are ready
	if not assets_ready:
		return

	# Check for mouse click or touch
	if event is InputEventMouseButton:
		if event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			_start_game()
	elif event is InputEventScreenTouch:
		if event.pressed:
			_start_game()

func _start_game():
	if not assets_ready:
		return

	print("[LoadingScreen] Starting game...")

	# Stop accepting input
	set_process_input(false)

	# Unpause the game
	get_tree().paused = false

	# Start background music
	GameManager.start_music()

	# Fade out animation (fade the background and content)
	var tween = create_tween()
	tween.set_parallel(true)
	tween.tween_property(background, "modulate:a", 0.0, 0.3)
	tween.tween_property(center_container, "modulate:a", 0.0, 0.3)
	tween.chain().tween_callback(queue_free)

func _on_loading_failed(error_message: String):
	print("[LoadingScreen] Loading failed: ", error_message)

	# Stop the loading animation
	if fade_tween:
		fade_tween.kill()
		fade_tween = null

	# Show error on label
	if start_label:
		start_label.text = "Loading Failed"
		start_label.add_theme_color_override("font_color", Color.RED)
		start_label.modulate.a = 1.0
