"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";

const measurementFields = [
  { key: "height", label: "Height", required: true },
  { key: "bust", label: "Bust", required: true },
  { key: "underbust", label: "Underbust", required: false },
  { key: "waist", label: "Waist", required: true },
  { key: "highHip", label: "High hip", required: false },
  { key: "fullHip", label: "Full hip", required: true },
  { key: "inseam", label: "Inseam", required: true },
  { key: "shoulderWidth", label: "Shoulder width", required: false },
] as const;

type MeasurementKey = (typeof measurementFields)[number]["key"];
type Measurements = Record<MeasurementKey, string>;
type Units = "in" | "cm";

const emptyMeasurements: Measurements = {
  height: "",
  bust: "",
  underbust: "",
  waist: "",
  highHip: "",
  fullHip: "",
  inseam: "",
  shoulderWidth: "",
};

const usernameSymbols = "!?.,:;@#$%&*-_+=/\\()[]{}";

function EmbroideredUsername({ username }: { username: string }) {
  return (
    <span className="body-profile-header__username" aria-label={username}>
      {Array.from(username.toLowerCase()).map((character, characterIndex) => {
        if (character === " ") {
          return <span className="embroidered-glyph embroidered-glyph--space" key={characterIndex} />;
        }

        const letterIndex = character.charCodeAt(0) - 97;
        const digitIndex = character >= "0" && character <= "9" ? Number(character) : -1;
        const symbolIndex = usernameSymbols.indexOf(character);
        const atlas = letterIndex >= 0 && letterIndex < 26 ? "lower" : digitIndex >= 0 ? "digits" : symbolIndex >= 0 ? "symbols" : "";
        const glyphIndex = atlas === "lower" ? letterIndex : atlas === "digits" ? digitIndex : symbolIndex;
        const columns = atlas === "lower" ? 7 : atlas === "digits" ? 5 : 6;
        const xStep = atlas === "lower" ? 50 : 43;
        const yStep = atlas === "lower" ? 68 : 53;

        if (!atlas) return null;

        return (
          <span
            className={`embroidered-glyph embroidered-glyph--${atlas}`}
            key={`${character}-${characterIndex}`}
            style={{
              backgroundPosition: `${(glyphIndex % columns) * -xStep}px ${Math.floor(glyphIndex / columns) * -yStep}px`,
            }}
          />
        );
      })}
    </span>
  );
}

function FullBodyGuide() {
  return (
    <svg
      className="body-capture__guide"
      viewBox="0 0 300 520"
      aria-hidden="true"
    >
      <path
        d="M61 35H28v33M239 35h33v33M61 485H28v-33M239 485h33v-33"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <circle
        cx="150"
        cy="83"
        r="35"
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 7"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <path
        d="M116 126c-17 17-21 49-22 86l-18 118m108-204c17 17 21 49 22 86l18 118M116 126c8 12 60 12 68 0l-12 176 19 151m-75-327 12 176-19 151m19-151h44"
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 7"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function resizeImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      const longestEdge = Math.max(image.naturalWidth, image.naturalHeight);
      const scale = Math.min(1, 1800 / longestEdge);
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")?.drawImage(image, 0, 0, width, height);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL("image/jpeg", 0.88));
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("That image could not be opened."));
    };

    image.src = objectUrl;
  });
}

export default function BodyProfileStudio({
  username,
}: {
  username: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState("");
  const [photo, setPhoto] = useState("");
  const [measurements, setMeasurements] =
    useState<Measurements>(emptyMeasurements);
  const [units, setUnits] = useState<Units>("in");
  const [consent, setConsent] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [doll, setDoll] = useState("");
  const [generationError, setGenerationError] = useState("");

  function clearCountdown() {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
  }

  function stopCamera() {
    clearCountdown();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function openCamera() {
    setCameraError("");
    setGenerationError("");

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is unavailable here. Upload a photo instead.");
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1080 },
          height: { ideal: 1920 },
        },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError(
        "The camera was blocked. Allow camera access in your browser or upload a photo.",
      );
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setCameraError("The camera is still waking up. Try again in a second.");
      return;
    }

    const longestEdge = Math.max(video.videoWidth, video.videoHeight);
    const scale = Math.min(1, 1800 / longestEdge);
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");

    if (!context) {
      setCameraError("The photo could not be captured. Please try again.");
      return;
    }

    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, width, height);
    setPhoto(canvas.toDataURL("image/jpeg", 0.88));
    setDoll("");
    setGenerationError("");
    stopCamera();
  }

  function startPictureCountdown() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setCameraError("The camera is still waking up. Try again in a second.");
      return;
    }

    clearCountdown();
    setCameraError("");
    let nextNumber = 5;
    setCountdown(nextNumber);

    countdownTimerRef.current = window.setInterval(() => {
      nextNumber -= 1;

      if (nextNumber === 0) {
        clearCountdown();
        capturePhoto();
        return;
      }

      setCountdown(nextNumber);
    }, 1000);
  }

  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/") || file.size > 12 * 1024 * 1024) {
      setCameraError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
      return;
    }

    try {
      setPhoto(await resizeImageFile(file));
      setDoll("");
      setCameraError("");
      setGenerationError("");
      stopCamera();
    } catch (error) {
      setCameraError(
        error instanceof Error ? error.message : "That image could not be opened.",
      );
    }
  }

  function updateMeasurement(key: MeasurementKey, value: string) {
    setMeasurements((current) => ({ ...current, [key]: value }));
  }

  const hasRequiredMeasurements = measurementFields
    .filter((field) => field.required)
    .every((field) => Number(measurements[field.key]) > 0);
  const canGenerate = Boolean(photo && consent && hasRequiredMeasurements);

  async function generateDoll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canGenerate || isGenerating) return;

    setIsGenerating(true);
    setGenerationError("");

    try {
      const response = await fetch("/api/dolls/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo, measurements, units, consent }),
      });
      const result = (await response.json()) as { doll?: string; error?: string };

      if (!response.ok || !result.doll) {
        throw new Error(result.error || "Your doll could not be generated.");
      }

      setDoll(result.doll);
    } catch (error) {
      setGenerationError(
        error instanceof Error ? error.message : "Your doll could not be generated.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <main className="body-profile-page">
      <header className="body-profile-header">
        <div>
          <p className="body-profile-header__howdy">
            <span className="body-profile-header__howdy-art" aria-hidden="true" />
            <EmbroideredUsername username={username} />
          </p>
          <h1 aria-label="Make your paper doll">
            <span className="body-profile-header__title-art" aria-hidden="true" />
          </h1>
        </div>
        <p className="body-profile-header__note">Picture on the left, measurements on the right—then watch your doll take your place.</p>
      </header>

      <form className="body-profile-layout" onSubmit={generateDoll}>
        <section className="body-profile-panel body-profile-panel--visual" aria-labelledby="photo-heading">
          <div className="body-profile-panel__heading">
            <span>01</span>
            <div>
              <h2 id="photo-heading">{doll ? "Your paper doll" : "Your full-length picture"}</h2>
              <p>{doll ? "A lightly illustrated version of you, ready to dress." : "Wear fitted clothing and keep your head and feet in frame."}</p>
            </div>
          </div>

          <div className={`body-capture${isGenerating ? " is-generating" : ""}`}>
            {doll ? (
              <img className="doll-stage__result" src={doll} alt="Your generated Stitch Circle paper doll" />
            ) : photo ? (
              <img className="body-capture__photo" src={photo} alt="Your selected full-body pose" />
            ) : (
              <video
                ref={videoRef}
                className={`body-capture__video${cameraOpen ? " is-visible" : ""}`}
                autoPlay
                muted
                playsInline
              />
            )}
            {!photo && !doll && <FullBodyGuide />}
            {!photo && !doll && !cameraOpen && (
              <p className="body-capture__empty">Stand straight, face forward, and let your arms rest naturally.</p>
            )}
            {countdown !== null && (
              <div
                key={countdown}
                className="body-capture__countdown"
                role="status"
                aria-live="assertive"
                aria-label={`Picture in ${countdown}`}
              >
                <strong>{countdown}</strong>
                <span>{countdown === 1 ? "Hold still" : "Get into position"}</span>
              </div>
            )}
            {isGenerating && (
              <div className="doll-stage__generating" role="status" aria-live="polite">
                <p>Stitching your likeness…</p>
                <div className="doll-loader" aria-hidden="true"><i /><i /><i /></div>
              </div>
            )}
          </div>

          <div className="body-capture__actions">
            {!photo && !doll && !cameraOpen && (
              <button className="stitched-button" type="button" onClick={openCamera}>
                Open camera
              </button>
            )}
            {!photo && !doll && cameraOpen && (
              <>
                <button
                  className="stitched-button"
                  type="button"
                  disabled={countdown !== null}
                  onClick={startPictureCountdown}
                >
                  {countdown !== null ? "Timer running…" : "Start 5-second timer"}
                </button>
                <button className="text-button" type="button" onClick={stopCamera}>
                  {countdown !== null ? "Cancel timer" : "Cancel"}
                </button>
              </>
            )}
            {!cameraOpen && !doll && (
              <label className="text-button body-capture__upload">
                {photo ? "Choose another" : "Upload instead"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} />
              </label>
            )}
            {photo && !doll && (
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setPhoto("");
                  setDoll("");
                }}
              >
                Remove
              </button>
            )}
            {doll && (
              <button className="text-button" type="button" onClick={() => { setPhoto(""); setDoll(""); }}>
                Take a new picture
              </button>
            )}
          </div>
          {cameraError && <p className="body-profile-error" role="alert">{cameraError}</p>}
          {generationError && <p className="body-profile-error" role="alert">{generationError}</p>}
        </section>

        <section className="body-profile-panel body-profile-panel--measurements" aria-labelledby="measurements-heading">
          <div className="body-profile-panel__heading body-profile-panel__heading--measurements">
            <span>02</span>
            <div>
              <h2 id="measurements-heading">Your measurements</h2>
              <p>Tiny stitches mark the required fields.</p>
            </div>
            <div className="unit-toggle" aria-label="Measurement units">
              {(["in", "cm"] as const).map((unit) => (
                <button
                  key={unit}
                  className={units === unit ? "is-active" : ""}
                  type="button"
                  onClick={() => setUnits(unit)}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>

          <div className="measurement-grid">
            {measurementFields.map((field) => (
              <label key={field.key}>
                <span>
                  {field.label}
                  {field.required && <i aria-label="required">✦</i>}
                </span>
                <div>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max={units === "in" ? "120" : "305"}
                    step="0.1"
                    value={measurements[field.key]}
                    required={field.required}
                    onChange={(event) => updateMeasurement(field.key, event.target.value)}
                  />
                  <em>{units}</em>
                </div>
              </label>
            ))}
          </div>

          <label className="body-consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>I am 18 or older, this is a picture of me, and I consent to creating my doll.</span>
          </label>

          <button
            className="stitched-button stitched-button--generate"
            type="submit"
            disabled={!canGenerate || isGenerating}
          >
            {isGenerating ? "Making your doll…" : doll ? "Make another version" : "Make my doll"}
          </button>
          <p className="doll-panel__privacy">
            Your original photo is sent only for this generation and is not displayed publicly.
          </p>
        </section>
      </form>
    </main>
  );
}
