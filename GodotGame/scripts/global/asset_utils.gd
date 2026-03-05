class_name AssetUtils
extends Node

## Utility functions for sprite scaling and collision shape generation

## Scale sprite to fit within max_size, keeping aspect ratio
static func scale_sprite_maintain_aspect(sprite: Sprite2D, max_size: Vector2) -> Vector2:
	if not sprite or not sprite.texture:
		return Vector2.ZERO

	var texture_size = sprite.texture.get_size()
	var scale_factor = min(
		max_size.x / texture_size.x,
		max_size.y / texture_size.y
	)

	var final_size = texture_size * scale_factor
	sprite.scale = Vector2(scale_factor, scale_factor)

	return final_size

## Update a CollisionShape2D to match the given size
static func update_collision_shape(collision_shape: CollisionShape2D, size: Vector2):
	if not collision_shape:
		return

	if collision_shape.shape is RectangleShape2D:
		collision_shape.shape.size = size
	else:
		push_warning("[AssetUtils] CollisionShape is not a RectangleShape2D")

## Apply a cached collision shape, scaled to match the sprite
static func apply_cached_collision_shape(collision_shape: CollisionShape2D, cached_shape: Shape2D, sprite_scale: Vector2):
	if not collision_shape or not cached_shape:
		return

	# For convex shapes, we need to scale the points
	if cached_shape is ConvexPolygonShape2D:
		var scaled_hull: PackedVector2Array = []
		for point in cached_shape.points:
			scaled_hull.append(point * sprite_scale)

		var scaled_shape = ConvexPolygonShape2D.new()
		scaled_shape.points = scaled_hull
		collision_shape.shape = scaled_shape
	else:
		# For other shapes, just assign directly
		collision_shape.shape = cached_shape

## Finds the densest rectangular region in a platform texture for collision.
## Ignores outlier pixels like grass blades sticking out at the top.
static func generate_platform_collision_data(sprite: Sprite2D, alpha_threshold: int = 128) -> Dictionary:
	if not sprite or not sprite.texture:
		push_warning("[AssetUtils] Invalid sprite for platform collision")
		return {}

	var texture = sprite.texture
	var image = texture.get_image()

	if not image:
		push_warning("[AssetUtils] Could not get image from texture")
		return {}

	var width = image.get_width()
	var height = image.get_height()

	print("[AssetUtils] Analyzing platform texture: ", width, "x", height)

	# Sample every 4th pixel instead of all (much faster)
	var sample_rate = 4

	# Find bounding box of all non-transparent pixels (with sampling)
	var min_x = width
	var min_y = height
	var max_x = 0
	var max_y = 0
	var total_opaque = 0

	for y in range(0, height, sample_rate):
		for x in range(0, width, sample_rate):
			var pixel = image.get_pixel(x, y)
			var alpha = int(pixel.a * 255)

			if alpha > alpha_threshold:
				min_x = min(min_x, x)
				min_y = min(min_y, y)
				max_x = max(max_x, x)
				max_y = max(max_y, y)
				total_opaque += 1

	if total_opaque == 0:
		push_warning("[AssetUtils] No opaque pixels found in platform texture")
		return {}

	print("[AssetUtils] Full bounding box: ", min_x, ",", min_y, " to ", max_x, ",", max_y)

	# Sweep down from top with thin horizontal line to find solid platform surface
	# Once we find a dense line (>80%), everything from there down is the collision box
	var full_height = max_y - min_y + 1
	var line_height = max(1, int(full_height * 0.1))  # 10% height line
	var density_threshold = 0.8  # 80% density to be considered solid

	var collision_min_y = min_y  # Default: use entire height
	var collision_max_y = max_y + 1

	# Sweep from top to bottom
	for line_start in range(min_y, max_y, max(5, line_height / 2)):  # Check every half-line
		var line_end = min(line_start + line_height, max_y + 1)
		var line_pixels = 0

		# Sample pixels in this horizontal line
		for y in range(line_start, line_end, sample_rate):
			for x in range(min_x, max_x + 1, sample_rate):
				var pixel = image.get_pixel(x, y)
				var alpha = int(pixel.a * 255)
				if alpha > alpha_threshold:
					line_pixels += 1

		# Calculate density of this line
		var sampled_width = ceil(float(max_x - min_x + 1) / sample_rate)
		var sampled_height = ceil(float(line_end - line_start) / sample_rate)
		var line_area = sampled_width * sampled_height
		var density = float(line_pixels) / float(line_area)

		# Found solid platform surface!
		if density >= density_threshold:
			collision_min_y = line_start
			print("[AssetUtils] Found solid surface at y=", line_start, " (density: ", density * 100, "%)")
			break

	# Collision box: from first solid line down to bottom
	# This ignores decorative grass blades at the top

	# Use the full horizontal extent
	var collision_width = max_x - min_x + 1
	var collision_height = collision_max_y - collision_min_y + 1

	# Calculate center offset (in texture coordinates, center origin)
	var collision_center_x = (min_x + max_x) / 2.0 - width / 2.0
	var collision_center_y = (collision_min_y + collision_max_y) / 2.0 - height / 2.0

	print("[AssetUtils] Platform collision: width=", collision_width, " height=", collision_height, " offset=(", collision_center_x, ",", collision_center_y, ")")

	return {
		"offset": Vector2(collision_center_x, collision_center_y),
		"size": Vector2(collision_width, collision_height)
	}

## Generate a convex collision shape from a sprite's non-transparent pixels.
## Returns the shape for caching, or null if it fails.
static func generate_convex_shape_from_sprite(
	sprite: Sprite2D,
	alpha_threshold: int = 128,
	simplification: float = 2.0
) -> Shape2D:
	if not sprite or not sprite.texture:
		push_warning("[AssetUtils] Invalid sprite")
		return null

	var texture = sprite.texture
	var image = texture.get_image()

	if not image:
		push_warning("[AssetUtils] Could not get image from texture")
		return null

	var width = image.get_width()
	var height = image.get_height()

	print("[AssetUtils] Analyzing texture: ", width, "x", height)

	# Only check every Nth pixel for edges (much faster, nearly identical results)
	var edge_points: Array[Vector2] = []
	var sample_rate = 2

	# Find edge points by sampling
	for y in range(0, height, sample_rate):
		for x in range(0, width, sample_rate):
			var pixel = image.get_pixel(x, y)
			var alpha = int(pixel.a * 255)

			if alpha > alpha_threshold:
				# Quick edge check: only check 4 cardinal directions (not all 8)
				var is_edge = false

				# Check if at image boundary
				if x == 0 or x >= width - 1 or y == 0 or y >= height - 1:
					is_edge = true
				else:
					# Check 4 neighbors (left, right, up, down)
					var neighbors = [
						image.get_pixel(x - 1, y),
						image.get_pixel(x + 1, y),
						image.get_pixel(x, y - 1),
						image.get_pixel(x, y + 1)
					]

					for neighbor in neighbors:
						if int(neighbor.a * 255) <= alpha_threshold:
							is_edge = true
							break

				if is_edge:
					# Convert from texture coordinates (top-left origin) to Godot coordinates (center origin)
					var point = Vector2(
						x - width / 2.0,
						y - height / 2.0
					)
					edge_points.append(point)

	print("[AssetUtils] Found ", edge_points.size(), " edge points (sampled)")

	if edge_points.size() < 3:
		push_warning("[AssetUtils] Not enough edge points found")
		return null

	# Reduce point cloud before hull calculation to keep it fast
	var reduced_points = edge_points
	if edge_points.size() > 100:
		reduced_points = _get_extreme_points(edge_points)
		print("[AssetUtils] Reduced to ", reduced_points.size(), " extreme points for faster processing")

	# Compute convex hull using Gift Wrapping algorithm (Jarvis march)
	var hull = _compute_convex_hull(reduced_points)

	print("[AssetUtils] Convex hull has ", hull.size(), " points")

	# Simplify the hull if requested
	if simplification > 0.0 and hull.size() > 8:
		hull = _simplify_polygon(hull, simplification)
		print("[AssetUtils] Simplified to ", hull.size(), " points")

	# Godot convex polygons need at least 3 points
	if hull.size() < 3:
		push_warning("[AssetUtils] Hull too small after simplification")
		return null

	# Create the convex polygon shape (without sprite scale - that's applied when assigning)
	var hull_array: PackedVector2Array = []
	for point in hull:
		hull_array.append(point)

	var convex_shape = ConvexPolygonShape2D.new()
	convex_shape.points = hull_array

	print("[AssetUtils] Created convex collision shape with ", hull_array.size(), " points")
	return convex_shape

## Generate and directly apply a convex collision shape to a CollisionShape2D
static func create_convex_collision_from_sprite(
	sprite: Sprite2D,
	collision_shape: CollisionShape2D,
	alpha_threshold: int = 128,
	simplification: float = 2.0
):
	if not sprite or not sprite.texture or not collision_shape:
		push_warning("[AssetUtils] Invalid sprite or collision_shape")
		return

	# Generate the base shape
	var base_shape = generate_convex_shape_from_sprite(sprite, alpha_threshold, simplification)

	if not base_shape:
		push_warning("[AssetUtils] Failed to generate shape, falling back to rectangle")
		var texture = sprite.texture
		if texture:
			var image = texture.get_image()
			update_collision_shape(collision_shape, Vector2(image.get_width(), image.get_height()))
		return

	# Apply sprite scale to the collision points
	if base_shape is ConvexPolygonShape2D:
		var scaled_hull: PackedVector2Array = []
		for point in base_shape.points:
			scaled_hull.append(point * sprite.scale)

		var scaled_shape = ConvexPolygonShape2D.new()
		scaled_shape.points = scaled_hull
		collision_shape.shape = scaled_shape

## Keep only the extreme points in 8 directions to reduce the point cloud
static func _get_extreme_points(points: Array[Vector2]) -> Array[Vector2]:
	if points.size() <= 100:
		return points

	var extremes: Array[Vector2] = []

	# 8 directional vectors (N, NE, E, SE, S, SW, W, NW)
	var directions = [
		Vector2(0, -1),   # North
		Vector2(1, -1),   # NorthEast
		Vector2(1, 0),    # East
		Vector2(1, 1),    # SouthEast
		Vector2(0, 1),    # South
		Vector2(-1, 1),   # SouthWest
		Vector2(-1, 0),   # West
		Vector2(-1, -1)   # NorthWest
	]

	# For each direction, find the point furthest in that direction
	for dir in directions:
		var max_dot = -INF
		var extreme_point = points[0]

		for point in points:
			var dot = point.dot(dir)
			if dot > max_dot:
				max_dot = dot
				extreme_point = point

		# Avoid duplicates
		if not extremes.has(extreme_point):
			extremes.append(extreme_point)

	# Also sample some additional points to maintain shape detail
	var sample_size = min(50, int(points.size() / 10.0))
	var step = max(1, int(points.size() / float(sample_size)))
	for i in range(0, points.size(), step):
		if not extremes.has(points[i]):
			extremes.append(points[i])
			if extremes.size() >= 100:  # Cap at 100 points
				break

	return extremes

## Convex hull via Jarvis march (gift wrapping)
static func _compute_convex_hull(points: Array[Vector2]) -> Array[Vector2]:
	if points.size() < 3:
		return points

	var hull: Array[Vector2] = []

	# Find the leftmost point (guaranteed to be on hull)
	var leftmost = points[0]
	var leftmost_idx = 0
	for i in range(points.size()):
		if points[i].x < leftmost.x or (points[i].x == leftmost.x and points[i].y < leftmost.y):
			leftmost = points[i]
			leftmost_idx = i

	var current_point = leftmost
	var current_idx = leftmost_idx

	# Wrap around the points
	while true:
		hull.append(current_point)
		var next_idx = 0

		# Find the most counter-clockwise point from current_point
		for i in range(points.size()):
			if i == current_idx:
				continue

			if next_idx == current_idx or _is_counter_clockwise(current_point, points[next_idx], points[i]):
				next_idx = i

		current_idx = next_idx
		current_point = points[next_idx]

		# We've wrapped around
		if current_point == leftmost:
			break

		# Safety check to prevent infinite loop
		if hull.size() > points.size():
			break

	return hull

## True if c is counter-clockwise (left) of the line a->b
static func _is_counter_clockwise(a: Vector2, b: Vector2, c: Vector2) -> bool:
	var cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
	return cross > 0

## Ramer-Douglas-Peucker polygon simplification
static func _simplify_polygon(points: Array[Vector2], epsilon: float) -> Array[Vector2]:
	if points.size() <= 2:
		return points

	# Find the point with maximum distance from the line between first and last
	var max_dist = 0.0
	var max_idx = 0

	var first = points[0]
	var last = points[points.size() - 1]

	for i in range(1, points.size() - 1):
		var dist = _point_to_line_distance(points[i], first, last)
		if dist > max_dist:
			max_dist = dist
			max_idx = i

	# If max distance is greater than epsilon, recursively simplify
	if max_dist > epsilon:
		# Recursive call on both segments
		var left_points: Array[Vector2] = []
		var right_points: Array[Vector2] = []

		for i in range(max_idx + 1):
			left_points.append(points[i])

		for i in range(max_idx, points.size()):
			right_points.append(points[i])

		var left_result = _simplify_polygon(left_points, epsilon)
		var right_result = _simplify_polygon(right_points, epsilon)

		# Combine results (removing duplicate middle point)
		var result: Array[Vector2] = []
		for p in left_result:
			result.append(p)
		for i in range(1, right_result.size()):
			result.append(right_result[i])

		return result
	else:
		# All points in between can be removed
		return [first, last]

## Calculate perpendicular distance from point to line segment
static func _point_to_line_distance(point: Vector2, line_start: Vector2, line_end: Vector2) -> float:
	var line_vec = line_end - line_start
	var point_vec = point - line_start

	var line_len_sq = line_vec.length_squared()
	if line_len_sq == 0:
		return point_vec.length()

	# Project point onto line
	var t = point_vec.dot(line_vec) / line_len_sq
	t = clamp(t, 0.0, 1.0)

	var projection = line_start + t * line_vec
	return point.distance_to(projection)
