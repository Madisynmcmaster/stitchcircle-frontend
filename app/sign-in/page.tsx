export default function SignInPage() {
  return (
    <main className="sign-in">
      <div className="sign-in__artboard">
        <img
          className="sign-in__image sign-in__image--base"
          src="/sign-in.svg"
          alt="Welcome to Stitch Circle sign-in panel embroidered in navy thread on white cloth"
          draggable={false}
        />

        <button
          className="sign-in__google"
          type="button"
          aria-label="Continue with Google"
          aria-disabled="true"
        >
          <span className="sr-only">Continue with Google</span>
        </button>

        <img
          className="sign-in__image sign-in__image--google-hover"
          src="/google-signin-flowers.svg"
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      </div>
    </main>
  );
}
