import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

type Measurements = Record<string, string>;

function cleanMeasurements(measurements: Measurements) {
  return Object.entries(measurements).reduce<Record<string, number>>(
    (cleaned, [key, value]) => {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue) && numericValue > 0) {
        cleaned[key] = numericValue;
      }
      return cleaned;
    },
    {},
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Doll generation is ready, but the image API key has not been connected yet." },
      { status: 503 },
    );
  }

  let body: {
    photo?: unknown;
    measurements?: unknown;
    units?: unknown;
    consent?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request could not be read." }, { status: 400 });
  }

  const photo = typeof body.photo === "string" ? body.photo : "";
  const units = body.units === "cm" ? "cm" : "inches";
  const measurements =
    body.measurements && typeof body.measurements === "object"
      ? cleanMeasurements(body.measurements as Measurements)
      : {};

  if (
    body.consent !== true ||
    !/^data:image\/(jpeg|png|webp);base64,/.test(photo) ||
    photo.length > 4_000_000 ||
    Object.keys(measurements).length < 5
  ) {
    return NextResponse.json(
      { error: "Add a valid full-body photo, the required measurements, and consent." },
      { status: 400 },
    );
  }

  const prompt = `
Create one full-length, front-facing realistic 2D paper doll based only on the adult person in the reference image.

Identity and body:
- Preserve the person's recognizable face, hairstyle, hair color, skin tone, visible body shape, and natural proportions.
- Use the supplied measurements as proportion guidance: ${JSON.stringify(measurements)} ${units}.
- Do not beautify, slim, enlarge, sexualize, or change their apparent ethnicity or age.
- Keep the entire figure visible from the top of the hair to the soles of both feet.

Pose and styling:
- Neutral standing pose facing forward, legs slightly separated, arms relaxed slightly away from the torso so garments can be layered later.
- Dress the person in a plain, opaque white fitted sleeveless top and plain, opaque white fitted mid-thigh shorts. Keep the outfit practical and non-revealing, like a neutral garment-fitting base layer. No lingerie, swimwear, lace, sheer fabric, glamour pose, cleavage emphasis, or sexual presentation.
- Render as a clean, softly cartoon-stylized fashion paper doll. Preserve the person's recognizable identity and the accurate, realistic body proportions guided by the measurements. Keep the body anatomy and silhouette natural and grounded. Stylize the face slightly more than the body: translate the person's real facial landmarks into clean, friendly illustrated shapes with simplified eyes, brows, nose, lips, cheeks, and jawline; use smooth whole-value skin tones with no pores or photographic micro-detail. Preserve their distinctive face shape, feature spacing, expression, hairstyle, and hair color—do not enlarge the eyes, shrink the nose, idealize, or change their age. Render hair, body, and clothing with confident whole color shapes, clean rounded contours, smooth flat-to-soft tonal shading, and only a very subtle paper finish. Avoid pencil strokes, sketch marks, grainy shading, photoreal skin texture, and photo-cutout edges. The face should feel about 60% cartoon-like and 40% realistic, while the body remains realistically proportioned and only gently illustrated; never exaggerated or chibi.

Composition:
- Plain warm-white background with no shadows, furniture, text, props, borders, or extra people.
- Center the figure vertically with even space around the entire body.
`;

  const imageResponse = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-image-2",
      images: [{ image_url: photo }],
      prompt,
      quality: "medium",
      size: "1024x1536",
      output_format: "png",
      moderation: "auto",
      user: user.id,
    }),
  });

  const result = (await imageResponse.json()) as {
    data?: Array<{ b64_json?: string }>;
    error?: { message?: string };
  };

  if (!imageResponse.ok || !result.data?.[0]?.b64_json) {
    console.error("Doll generation failed", imageResponse.status, result.error?.message);
    const wasSafetyRejection =
      imageResponse.status === 400 &&
      /safety|sexual|moderation/i.test(result.error?.message ?? "");

    return NextResponse.json(
      {
        error: wasSafetyRejection
          ? "The image safety system could not process this photo. Please try a different fully clothed, front-facing photo."
          : "The doll could not be generated this time. Please try a different photo.",
      },
      { status: imageResponse.status >= 500 ? 502 : 400 },
    );
  }

  return NextResponse.json({
    doll: `data:image/png;base64,${result.data[0].b64_json}`,
  });
}
