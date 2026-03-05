extends Node2D

## Pauses the game on load until the loading screen starts it

func _ready():
	# Don't pause if this is a restart
	if GameManager.is_restarting:
		print("[Main] Restart detected, not pausing")
		return

	# Pause the game immediately until user starts it
	print("[Main] Pausing game until user clicks Start Game...")
	get_tree().paused = true

	# Note: Game will be unpaused by loading_screen.gd when button is clicked
