code app/api/courses/search/route.tsimport Link from "next/link";

const courses = [
  {
    title: "CS50: Introduction to Computer Science",
    provider: "Harvard University",
    level: "Beginner",
    length: "12 weeks",
    image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=720&q=75",
    alt: "Learner studying at a laptop in a bright workspace",
    tone: "blue",
  },
  {
    title: "Google Data Analytics",
    provider: "Google",
    level: "Beginner",
    length: "6 months",
    image:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=720&q=75",
    alt: "Colorful data charts on a computer screen",
    tone: "violet",
  },
  {
    title: "Responsive Web Design",
    provider: "freeCodeCamp",
    level: "Beginner",
    length: "300 hours",
    image:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=720&q=75",
    alt: "A creative coding workspace with a laptop",
    tone: "amber",
  },
];

function ArrowIcon() {
  return (
    <svg
      className="arrow-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StudioMark() {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="13.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="m12 24 5-8 4 5 7-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="12" r="2.5" fill="#b9afff" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="home-page">
      <header className="site-header">
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="/" className="brand-lockup">
            <span className="brand-mark"><StudioMark /></span>
            <span>quest<span className="brand-light">learn</span></span>
          </Link>
          <div className="nav-links">
            <Link href="/courses">Explore</Link>
            <Link href="/login">Sign in</Link>
            <Link href="/sign-up" className="button button-dark nav-cta">
              Start your journey <ArrowIcon />
            </Link>
          </div>
        </nav>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> A creative space for curious minds</span>
          <h1>Your next big idea starts with <em>learning.</em></h1>
          <p className="hero-description">
            Find a skill, shape a learning path, and turn the things you&apos;re curious about into things you can create.
          </p>
          <div className="hero-actions">
            <Link href="/sign-up" className="button button-dark">
              Start making progress <ArrowIcon />
            </Link>
            <Link href="/courses" className="text-link">Explore courses <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="hero-note">
            <div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span></div>
            <p><strong>Learn it. Try it. Make it yours.</strong><br />A personal workspace for your next idea.</p>
          </div>
        </div>

        <div className="hero-art">
          <img
            className="hero-photo"
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=78"
            alt="Students sharing ideas and learning together around a laptop"
            fetchPriority="high"
            decoding="async"
          />
          <div className="photo-shade" />
          <div className="photo-caption">
            <span className="caption-kicker">IDEAS IN PROGRESS</span>
            <span className="caption-title">Make room<br />for what&apos;s next.</span>
          </div>
          <div className="floating-note">
            <span className="note-icon">✳</span>
            <div><strong>New skills, new possibilities</strong><small>Your next idea starts here</small></div>
          </div>
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
        </div>
      </section>

      <div className="ticker" aria-label="Learn at your pace and make something new">
        <span>MAKE SOMETHING NEW</span><i>✳</i><span>LEARN AT YOUR PACE</span><i>✳</i>
        <span>STAY CURIOUS</span><i>✳</i><span>MAKE SOMETHING NEW</span>
      </div>

      <section className="intro-section">
        <div className="section-heading">
          <span className="eyebrow">A learning workspace built around you</span>
          <h2>Less overwhelm.<br /><em>More making.</em></h2>
        </div>
        <p className="intro-copy">
          Bring your courses, projects, and small wins into one place. Make a plan that fits your life, then turn what you learn into something real.
        </p>
      </section>

      <section className="feature-grid" aria-label="How QuestLearn helps you learn">
        <article className="feature-card feature-card-indigo">
          <div className="feature-icon">↗</div>
          <span className="feature-number">01 — FIND YOUR WAY</span>
          <h3>Turn ideas into a plan.</h3>
          <p>Shape a big goal into clear, doable steps that make it easier to get started.</p>
          <span className="feature-doodle doodle-path" aria-hidden="true">〰</span>
        </article>
        <article className="feature-card feature-card-peach">
          <div className="feature-icon">◷</div>
          <span className="feature-number">02 — FIND YOUR FLOW</span>
          <h3>Make time to explore.</h3>
          <p>Build a learning rhythm that works for you and keep track of the time you put in.</p>
          <span className="feature-doodle doodle-orbit" aria-hidden="true">◎</span>
        </article>
        <article className="feature-card feature-card-yellow">
          <div className="feature-icon">✦</div>
          <span className="feature-number">03 — SEE WHAT YOU CAN DO</span>
          <h3>Collect your small wins.</h3>
          <p>Keep your milestones close and see how practice turns new skills into real projects.</p>
          <span className="feature-doodle doodle-spark" aria-hidden="true">✦</span>
        </article>
      </section>

      <section className="course-section">
        <div className="course-heading">
          <div>
            <span className="eyebrow">Pick a skill and see where it takes you</span>
            <h2>Start with a <em>spark.</em></h2>
          </div>
          <Link href="/courses" className="text-link">Browse all courses <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="course-grid">
          {courses.map((course) => (
            <article key={course.title} className={`course-card course-${course.tone}`}>
              <div className="course-image-wrap">
                <img src={course.image} alt={course.alt} loading="lazy" decoding="async" />
                <span className="course-level">{course.level}</span>
              </div>
              <div className="course-info">
                <span className="course-provider">{course.provider}</span>
                <h3>{course.title}</h3>
                <div className="course-meta"><span>↗ Self-paced learning</span><span>{course.length}</span></div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="closing-section">
        <img
          className="closing-image"
          src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=75"
          alt="Creative teammates sharing ideas at a collaborative workspace"
          loading="lazy"
          decoding="async"
        />
        <div className="closing-shade" aria-hidden="true" />
        <div className="closing-copy">
          <span className="eyebrow">Make space for your next idea</span>
          <h2>Learn something.<br /><em>Make something.</em></h2>
          <p>Choose a skill you&apos;re curious about. We&apos;ll help you turn it into a plan you can follow.</p>
          <Link href="/sign-up" className="button button-cream">Build your learning space <ArrowIcon /></Link>
        </div>
        <span className="closing-scribble" aria-hidden="true">✳</span>
      </section>

      <footer className="site-footer">
        <Link href="/" className="brand-lockup">
          <span className="brand-mark"><StudioMark /></span>
          <span>quest<span className="brand-light">learn</span></span>
        </Link>
        <p>Made for curious minds and the things they create.</p>
        <span>© 2026 QuestLearn</span>
      </footer>
    </main>
  );
}
