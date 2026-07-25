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

        <a
          className="sign-in__google"
          href="/auth/google"
          aria-label="Continue with Google"
        >
          <span className="sr-only">Continue with Google</span>
        </a>

        <a
          className="sign-in__apple"
          href="/auth/apple"
          aria-label="Continue with Apple"
        >
          <span className="sr-only">Continue with Apple</span>
        </a>

        <img
          className="sign-in__image sign-in__image--google-hover"
          src="/google-signin-flowers.svg"
          alt=""
          aria-hidden="true"
          draggable={false}
        />

        <img
          className="sign-in__image sign-in__image--apple-hover"
          src="/apple-signin-hover.svg"
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      </div>
    </main>
  );
}
