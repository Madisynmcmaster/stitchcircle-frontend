import Link from "next/link";

export default function Home() {
  return (
    <main className="landing">
      <img
        className="landing__image landing__image--base"
        src="/landing.svg"
        alt="Three concentric circles embroidered in white thread on black fabric, with Enter stitched in the center"
      />
      <Link
        className="landing__enter"
        href="/sign-in"
        aria-label="Enter Stitch Circle"
      />
      <img
        className="landing__image landing__image--hover"
        src="/landing-hover.svg"
        alt=""
        aria-hidden="true"
      />
    </main>
  );
}
