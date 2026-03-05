extends Node

## Loads game assets from the server and caches them for use across scenes

signal assets_loaded
signal wallpaper_loaded  # Emitted when wallpaper texture is loaded (for loading screen)
signal music_loaded  # Emitted when background music is loaded
signal loading_failed(error_message: String)

# Loaded assets stored in memory
var textures: Dictionary = {}
var metadata: Dictionary = {}
var collision_shapes: Dictionary = {}  # Cached collision shapes for entities
var platform_collision_data: Dictionary = {}  # Cached collision data for platforms
var music_stream: AudioStream = null  # Background music audio stream

var game_id: String = ""
var is_loading: bool = false
var is_loaded: bool = false

# Server URL (relative since served from same origin)
const SERVER_BASE_URL = "/uploads/"
const API_BASE_URL = "/api/games/"
const MUSIC_BASE_URL = "/assets/music/"

func _ready():
	# Make sure AssetLoader keeps running even when game is paused
	process_mode = Node.PROCESS_MODE_ALWAYS

	print("[AssetLoader] Initialized")
	detect_game_id_and_load()

# Detect game_id from the URL and start loading
func detect_game_id_and_load():
	if not OS.has_feature("web"):
		print("[AssetLoader] Not running in web, using default assets")
		# Mark as loaded so game doesn't wait forever
		is_loaded = true
		assets_loaded.emit()
		return

	# Get game_id from URL query parameter (?gameId=xxx)
	var js_code = """
	(function() {
		const params = new URLSearchParams(window.location.search);
		return params.get('gameId') || '';
	})();
	"""

	var detected_id = JavaScriptBridge.eval(js_code, true)

	if detected_id and str(detected_id) != "":
		game_id = str(detected_id)
		print("[AssetLoader] Detected game_id: ", game_id)
		load_assets_from_server()
	else:
		push_error("[AssetLoader] No game_id found in URL!")
		loading_failed.emit("No game_id found in URL")

func load_assets_from_server():
	if is_loading:
		print("[AssetLoader] Already loading...")
		return

	is_loading = true
	print("[AssetLoader] Loading assets for game_id: ", game_id)

	# Get base URL dynamically (works for any domain)
	var base_url = ""
	if OS.has_feature("web"):
		var js_get_origin = "window.location.origin"
		base_url = JavaScriptBridge.eval(js_get_origin, true)
		print("[AssetLoader] Base URL from browser: ", base_url)
	else:
		base_url = "http://localhost:3001"  # Fallback for editor testing
		print("[AssetLoader] Base URL (editor fallback): ", base_url)

	# Load all assets in parallel
	print("[AssetLoader] Starting parallel load of all assets...")
	var all_assets = ["player", "player_jumped", "player_falling", "enemy", "platform1", "platform2", "collectable", "background", "start_wallpaper"]

	# Create separate HTTPRequest nodes for each asset and start immediately
	var loaders = []
	for i in range(all_assets.size()):
		var loader = HTTPRequest.new()
		loader.timeout = 10.0  # 10 second timeout
		add_child(loader)
		loaders.append(loader)

		# Trigger request immediately with unique node
		var asset_type = all_assets[i]
		var enhanced_url = base_url + SERVER_BASE_URL + game_id + "/" + asset_type + "_enhanced.png"
		print("[AssetLoader] Starting request for ", asset_type, " - ", enhanced_url)
		var error = loader.request(enhanced_url)
		if error != OK:
			push_error("[AssetLoader] Failed to start request for ", asset_type, " - error: ", error)

	# Track completion with a mutable array (workaround for lambda scope issues)
	var completion_state = {"count": 0, "wallpaper_loaded": false}
	var results = []
	for i in range(loaders.size()):
		results.append(null)

	# Connect each loader's signal
	for i in range(loaders.size()):
		var asset_index = i
		loaders[i].request_completed.connect(func(result, response_code, headers, body):
			print("[AssetLoader] Got response for ", all_assets[asset_index], " - code: ", response_code)
			results[asset_index] = [result, response_code, headers, body]
			completion_state["count"] += 1
			print("[AssetLoader] Completed ", completion_state["count"], "/", loaders.size())

			# Show wallpaper on loading screen as soon as it arrives
			if all_assets[asset_index] == "start_wallpaper" and response_code == 200 and not completion_state["wallpaper_loaded"]:
				completion_state["wallpaper_loaded"] = true
				if process_image_data("start_wallpaper", body):
					print("[AssetLoader] Wallpaper texture ready for loading screen")
					wallpaper_loaded.emit()
		)

	# Wait for all to complete
	print("[AssetLoader] Waiting for all ", loaders.size(), " requests to complete...")
	while completion_state["count"] < loaders.size():
		await get_tree().process_frame

	print("[AssetLoader] All requests completed! Processing results...")

	# Process all results
	for i in range(loaders.size()):
		var asset_type = all_assets[i]
		var result = results[i]
		var response_code = result[1]
		var body = result[3]

		var success = false
		# Try to load from enhanced
		if response_code == 200:
			success = process_image_data(asset_type, body)
			if success:
				print("[AssetLoader] Using enhanced version of", asset_type)

		# Fallback to regular version if enhanced failed
		if not success:
			print("[AssetLoader] Enhanced failed for ", asset_type, ", trying regular...")
			var regular_url = base_url + SERVER_BASE_URL + game_id + "/" + asset_type + ".png"
			loaders[i].request(regular_url)
			var fallback_result = await loaders[i].request_completed
			var fallback_code = fallback_result[1]
			var fallback_body = fallback_result[3]

			print("[AssetLoader] Got fallback response for ", asset_type, " - code: ", fallback_code)

			if fallback_code == 200:
				success = process_image_data(asset_type, fallback_body)
				if success:
					print("[AssetLoader] Using regular version of", asset_type)

		if not success:
			push_warning("[AssetLoader] Failed to load both enhanced and regular version of ", asset_type)

		print("[AssetLoader] Finished loading: ", asset_type)
		loaders[i].queue_free()

	# Load metadata directly as static file (faster than API)
	print("[AssetLoader] Loading metadata for music selection...")
	var metadata_url = base_url + SERVER_BASE_URL + game_id + "/metadata.json"
	await load_metadata_from_url(metadata_url)

	# Load background music if specified in metadata
	if metadata.has("music") and metadata["music"] != "":
		var music_filename = metadata["music"]
		print("[AssetLoader] Loading background music: ", music_filename)
		var music_url = base_url + MUSIC_BASE_URL + music_filename
		await load_music_from_url(music_url)
	else:
		print("[AssetLoader] No music specified in metadata")

	is_loading = false
	is_loaded = true

	# Pre-generate collision shapes for entities that use convex collision
	print("[AssetLoader] Pre-generating collision shapes...")
	_pregenerate_collision_shapes()

	print("[AssetLoader] All assets loaded successfully!")
	assets_loaded.emit()

# Try enhanced version first, fall back to regular
func load_texture_with_fallback(asset_type: String, base_url: String):
	# Try enhanced version first
	var enhanced_url = base_url + SERVER_BASE_URL + game_id + "/" + asset_type + "_enhanced.png"
	print("[AssetLoader] Trying enhanced URL: ", enhanced_url)
	var success = await load_texture_from_url(asset_type, enhanced_url)

	if success:
		print("[AssetLoader] Using enhanced version of", asset_type)
		return

	# Fallback to regular version
	var regular_url = base_url + SERVER_BASE_URL + game_id + "/" + asset_type + ".png"
	print("[AssetLoader] Enhanced failed, trying regular URL: ", regular_url)
	success = await load_texture_from_url(asset_type, regular_url)

	if success:
		print("[AssetLoader] Using regular version of", asset_type)
	else:
		push_warning("[AssetLoader] Failed to load both enhanced and regular version of ", asset_type)

func process_image_data(asset_name: String, body: PackedByteArray) -> bool:
	var image = Image.new()
	var error = image.load_png_from_buffer(body)

	if error != OK:
		return false

	var texture = ImageTexture.create_from_image(image)
	textures[asset_name] = texture
	return true

func load_texture_from_url(asset_name: String, url: String) -> bool:
	var http = HTTPRequest.new()
	add_child(http)

	http.request(url)
	var result = await http.request_completed

	var response_code = result[1]
	var body = result[3]

	http.queue_free()

	if response_code != 200:
		return false

	# Create image from PNG bytes
	var image = Image.new()
	var error = image.load_png_from_buffer(body)

	if error != OK:
		push_error("[AssetLoader] Failed to decode PNG for ", asset_name)
		return false

	# Create texture
	var texture = ImageTexture.create_from_image(image)
	textures[asset_name] = texture
	print("[AssetLoader] Loaded ", asset_name, " (", image.get_size(), ")")
	return true

func load_metadata_from_url(url: String):
	var http = HTTPRequest.new()
	add_child(http)

	http.request(url)
	var result = await http.request_completed

	var response_code = result[1]
	var body = result[3]

	http.queue_free()

	if response_code != 200:
		push_warning("[AssetLoader] Failed to load metadata (code: ", response_code, ")")
		return

	# Parse JSON (raw metadata file, not API wrapper)
	var json = JSON.new()
	var parse_result = json.parse(body.get_string_from_utf8())

	if parse_result != OK:
		push_error("[AssetLoader] Failed to parse metadata JSON")
		return

	metadata = json.data
	print("[AssetLoader] Loaded metadata")

func load_music_from_url(url: String):
	var http = HTTPRequest.new()
	add_child(http)

	http.request(url)
	var result = await http.request_completed

	var response_code = result[1]
	var body = result[3]

	http.queue_free()

	if response_code != 200:
		push_warning("[AssetLoader] Failed to load music (code: ", response_code, ")")
		return

	var audio = AudioStreamOggVorbis.load_from_buffer(body)
	if audio:
		music_stream = audio
		print("[AssetLoader] Loaded music")
		music_loaded.emit()
	else:
		push_error("[AssetLoader] Failed to parse OGG audio data")

func get_texture(asset_name: String) -> ImageTexture:
	if textures.has(asset_name):
		return textures[asset_name]
	else:
		push_warning("[AssetLoader] Texture '", asset_name, "' not found")
		return null

func get_metadata() -> Dictionary:
	return metadata

func are_assets_ready() -> bool:
	return is_loaded

func get_collision_shape(asset_name: String) -> Shape2D:
	if collision_shapes.has(asset_name):
		return collision_shapes[asset_name]
	else:
		return null

func get_platform_collision_data(platform_type: String) -> Dictionary:
	if platform_collision_data.has(platform_type):
		return platform_collision_data[platform_type]
	else:
		return {}

func get_music() -> AudioStream:
	return music_stream

# Pre-generate collision shapes so spawned entities don't need to recalculate them
func _pregenerate_collision_shapes():
	# Generate convex collision shapes for entities
	var entities = ["player", "enemy"]

	for asset_name in entities:
		var texture = get_texture(asset_name)
		if not texture:
			print("[AssetLoader] Skipping collision shape for ", asset_name, " - no texture")
			continue

		print("[AssetLoader] Generating collision shape for ", asset_name, "...")

		# Create temporary sprite to analyze
		var temp_sprite = Sprite2D.new()
		temp_sprite.texture = texture
		temp_sprite.scale = Vector2.ONE  # Use original scale for shape generation

		# Generate the shape
		var shape = AssetUtils.generate_convex_shape_from_sprite(temp_sprite, 128, 2.0)

		if shape:
			collision_shapes[asset_name] = shape
			print("[AssetLoader] Cached collision shape for ", asset_name)
		else:
			push_warning("[AssetLoader] Failed to generate collision shape for ", asset_name)

		temp_sprite.queue_free()

	# Generate platform collision data
	var platforms = ["platform1", "platform2"]

	for platform_type in platforms:
		var texture = get_texture(platform_type)
		if not texture:
			print("[AssetLoader] Skipping platform collision for ", platform_type, " - no texture")
			continue

		print("[AssetLoader] Generating platform collision data for ", platform_type, "...")

		# Create temporary sprite to analyze
		var temp_sprite = Sprite2D.new()
		temp_sprite.texture = texture
		temp_sprite.scale = Vector2.ONE  # Use original scale for data generation

		# Generate the collision data
		var data = AssetUtils.generate_platform_collision_data(temp_sprite, 128)

		if data.has("offset") and data.has("size"):
			platform_collision_data[platform_type] = data
			print("[AssetLoader] Cached platform collision data for ", platform_type)
		else:
			push_warning("[AssetLoader] Failed to generate platform collision data for ", platform_type)

		temp_sprite.queue_free()
