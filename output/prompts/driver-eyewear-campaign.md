# Prompt — luxury eyewear campaign in a car (adapted to our character)

## Original (supplied by user, verbatim)

Adult man seated in the driver seat of a premium car, photographed as a product-first luxury eyewear campaign close portrait. The sunglasses are the visual hero.

Pose: torso angled slightly three-quarter camera-right, shoulders relaxed into the seat, head turned back toward camera, gaze directed through the lenses toward the viewer, one hand resting near the temple of the sunglasses as if adjusting the frame.

Scene: dark luxury car interior at night with blurred city lights outside the window, subtle dashboard glow, clean premium environment, no extra objects competing with the face or eyewear.

Wardrobe/styling: black jacket with a sharp collar, clean minimal styling, polished metal aviator sunglasses with smoke-grey lenses and thin silver temples.

Lighting: direct on-camera flash as the primary key light, weak cool city spill from camera-left, fill ratio 1:8, faint rim light from outside the window tracing the frame edge and cheek contour.

Camera: 90mm lens, f/2.5, eye-level angle, tight head-and-shoulders framing, vertical 4:5 aspect ratio, campaign-ready advertising realism.

Coherence details: realistic skin texture, natural flash shadow behind the ear and jawline, soft dashboard reflections on the lower frame, controlled lens glare that does not hide the sunglasses shape, unified dark tones across face, frame and car interior.

Realism constraints: no influencer feel, no casual selfie energy, no clutter, no unrealistic neon spill, keep the sunglasses clearly readable and campaign-dominant

## Adapted — character clause swapped in, everything else untouched

A man in his early twenties, thick glossy black curly hair swept up and slightly tousled, thick straight dark eyebrows, dark brown almond eyes, straight nose, thin moustache with a short chin beard and light cheek stubble, warm light-olive skin, seated in the driver seat of a premium car, photographed as a product-first luxury eyewear campaign close portrait. The sunglasses are the visual hero.

Pose: torso angled slightly three-quarter camera-right, shoulders relaxed into the seat, head turned back toward camera, gaze directed through the lenses toward the viewer, one hand resting near the temple of the sunglasses as if adjusting the frame.

Scene: dark luxury car interior at night with blurred city lights outside the window, subtle dashboard glow, clean premium environment, no extra objects competing with the face or eyewear.

Wardrobe/styling: black jacket with a sharp collar, clean minimal styling, polished metal aviator sunglasses with smoke-grey lenses and thin silver temples.

Lighting: direct on-camera flash as the primary key light, weak cool city spill from camera-left, fill ratio 1:8, faint rim light from outside the window tracing the frame edge and cheek contour.

Camera: 90mm lens, f/2.5, eye-level angle, tight head-and-shoulders framing, vertical 4:5 aspect ratio, campaign-ready advertising realism.

Coherence details: realistic skin texture, natural flash shadow behind the ear and jawline, soft dashboard reflections on the lower frame, controlled lens glare that does not hide the sunglasses shape, unified dark tones across face, frame and car interior.

Realism constraints: no influencer feel, no casual selfie energy, no clutter, no unrealistic neon spill, keep the sunglasses clearly readable and campaign-dominant.

## Notes for the render

- Face fidelity: generate with the clause above, then run
  `python3 tools/face/transplant.py <generated.png> output/character-face-ref.png <out.png> --feather 7`
  because prompt-only generation drifts the face. Eyes are behind smoke-grey lenses, so keep the lens glare low enough
  that the eye sockets still read for the transplant.
- Aspect: 4:5 → 1080×1350 (or 1152×1440), not the 768×1641 poster format.
- Wardrobe is fixed by the prompt (black jacket, sharp collar) — our usual turtleneck is deliberately not used.
