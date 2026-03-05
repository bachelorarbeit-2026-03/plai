// Sent to AI to analyze the warped template and generate per-asset enhancement prompts
export const TEMPLATE_ANALYSIS_PROMPT = `
You are analyzing a hand-drawn game template with labeled boxes.
The image contains rectangles with colored borders representing different game elements:
- Player (green border)
- Enemy (red border)
- Platform 1 (blue border)
- Platform 2 (cyan border)
- Collectable (orange/yellow border)
- Background (pink/purple border)

For EACH labeled box you can see, analyze the hand-drawn content inside and generate a VERY DETAILED enhancement prompt.
Your prompt will be used to generate a higher-quality version that PRESERVES THE EXACT SAME DRAWING with minimal changes.

CRITICAL RULES - THE ENHANCED IMAGE MUST:
- Keep the EXACT SAME line-art, shapes, and features as the original drawing
- Keep the SAME colors that are already present in the sketch
- Keep the SAME pose, expression, and proportions
- Keep the SAME art style (stick figure stays stick figure, cartoon stays cartoon, etc.)
- ONLY improve: line smoothness, remove sketchy/rough edges, add subtle shading/depth
- IMPORTANT: Make all lines clearly visible with consistent, bold line weight - do NOT draw thin/faint lines that are hard to see
- DO NOT add new features, accessories, or details that aren't already drawn
- DO NOT change the character design or reimagine it
- Think of it as: "trace over the original drawing with cleaner lines" NOT "draw a new version"

Also, based on the visual elements of the game (the character, enemy, setting), generate a creative and friendly name for this game (e.g., 'Ninja Run', 'Space Jump', 'Forest Adventure').
IMPORTANT: The name MUST be a Short Title (maximum 3 words).

Additionally, choose the most fitting background music for this game based on the visual theme and mood.
Available music options (filename: description):
- spooky_mysterious_skeleton.ogg: Spooky, mysterious, skeleton/halloween theme
- epic_mysterious_scary.ogg: Epic, mysterious, scary atmosphere
- happy_synthwave_arcade.ogg: Happy, synthwave, arcade/retro feel
- simple_cute_synth.ogg: Simple, cute, synth melody
- cozy_comfortable_synth.ogg: Cozy, comfortable, relaxing synth
- medieval_epic_adventure.ogg: Medieval, epic, adventure theme
- medieval_fast_magical.ogg: Medieval, fast-paced, magical
- scifi_space_adventure_futuristic.ogg: Sci-fi, space, adventure, futuristic
- dark_scifi_space_epic_adventure.ogg: Dark sci-fi, space, epic adventure

Choose the music that best matches the overall visual style, characters, and setting of the game.

Return ONLY a valid JSON object (no markdown, no explanation) with this structure:
{
    "name": "The Generated Game Name",
    "music": "filename.mp3",
    "player": "description and enhancement instructions for player",
    "enemy": "description and enhancement instructions for enemy",
    "platform1": "description and enhancement instructions for platform1",
    "platform2": "description and enhancement instructions for platform2",
    "collectable": "description and enhancement instructions for collectable",
    "background": "description and enhancement instructions for background"
}

For each prompt, you MUST:
1. Start with: "A detailed, high-quality digital illustration of [describe EXACTLY what you see]."
2. List ALL visible features in extreme detail: colors, clothing items, facial features, body parts, accessories, expressions, items held, hair style, etc.
3. State: "The character is drawn in a [describe exact style - e.g., 'simple stick-figure style', 'basic cartoon style', 'child-like drawing style'] with [list specific art characteristics]."
4. For player (green box): MUST include "running and facing to the right" in the description
5. State: "Recreate this EXACT drawing, but with cleaner, smoother lines, bold line weight for visibility, and subtle shading for depth."
6. For player/enemy/platforms/collectable: Add "The entire [asset] must be fully visible, centered, and isolated on a completely white background. No box, no borders, no text, no shadows — only the [asset]."
7. For background (pink/purple box): Add "The background should fill the entire image as a detailed, seamless, horizontally tileable scene that loops horizontally. The background extends edge-to-edge with no white space or centering."

Example format for a stick-figure ninja player:
"player": "A highly detailed, high-quality digital illustration of a stick-figure ninja warrior. The character has a thin stick-figure body with simple circular head, stick arms and legs. He wears a blue headband tied around his head with short black spiky hair visible above it. His face shows two small dot eyes and a small curved line forming a confident smirk. He holds a gray/silver sword in his right hand (a simple blade with basic handle). He is running and oriented facing to the right. The character is drawn in a simple stick-figure style with minimal detail and playful proportions.
Recreate this EXACT drawing, but with cleaner, smoother lines, bold line weight for visibility, and subtle shading for depth. The entire character must be fully visible, centered, and isolated on a completely white background. No box, no borders, no text, no shadows — only the character."

Example format for a background:
"background": "A highly detailed, high-quality digital illustration of a simple landscape scene. The sketch shows basic hills or ground with a sky above, drawn in a minimalist style with simple lines and colors.
Recreate a SIMILAR scene, but with cleaner execution and improved color grading. The background should fill the entire image as a seamless, horizontally tileable scene that loops horizontally. The background extends edge-to-edge with no white space or centering."`;

// Jumping/falling variants of the enhanced player
export const PLAYER_STATE_PROMPTS = {
    jumped: "Generate an illustration that looks the same as this one but make the character in the image jump or fly. Keep it on a completely white background with nothing else. Keep the orientation of the character.",
    falling: "Generate an illustration that looks the same as this one but make the character in the image free fall. Keep it on a completely white background with nothing else. Keep the orientation of the character."
};

// Combines player + platform into a loading screen wallpaper
export const WALLPAPER_GENERATION_PROMPT = `
One picture is a character, the other picture is a platform that the character should stand on.
Take this image of a character and make it face the viewer, while keeping it as close as possible to the original art style with original lines.
Add a detailed and complementary background to put even more focus on this character. It should feel like a high quality wallpaper. The body is oriented to the viewer.
If the character has hands, then it should wave at the viewer. The wallpaper should feel inviting. The character is standing on the provided platform.
Do not add text-boxes or text - keep it as a clean but detailed wallpaper.`;
