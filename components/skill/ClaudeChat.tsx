import s from "./skill.module.css";

export function Spark() {
  return (
    <svg viewBox="0 0 100 100" className={s.spark} aria-hidden>
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x="46" y="8" width="8" height="40" rx="4" transform={`rotate(${i * 36} 50 50)`} />
      ))}
    </svg>
  );
}

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A real test conversation, shown in a drawn Claude window so people recognise where they will type. */
export function ClaudeChat({ prompt, ideas }: { prompt: string; ideas: string[] }) {
  return (
    <figure>
      <div className={s.window}>
        <div className={s.side} aria-hidden>
          <p className={s.word}><Spark />Claude</p>
          <p className={s.newChat}><svg viewBox="0 0 20 20" {...line}><path d="M10 4v12M4 10h12" /></svg>New chat</p>
          <p><svg viewBox="0 0 20 20" {...line}><path d="M4 5h12v8H9l-3.500 3v-3H4z" /></svg>Chats</p>
          <p><svg viewBox="0 0 20 20" {...line}><path d="M4 7h12v9H4zM7.500 7V4.500h5V7" /></svg>Customize</p>
          <p className={s.recent}>Recents</p>
          <p className={s.open}>Roblox game</p>
        </div>
        <div className={s.chat}>
          <p className={s.bar} aria-hidden><Spark />Claude</p>
          <div className={s.thread}>
            <p className={s.me}>{prompt}</p>
            <div className={s.claude}>
              <p className={s.used}><svg viewBox="0 0 20 20" aria-hidden {...line}><path d="M5 3h7l3 3v11H5zM12 3v3h3" /></svg>Read the roblox-game skill</p>
              <p>First we pick the idea. Here are ten:</p>
              <ol>{ideas.map((x) => <li key={x}>{x}</li>)}</ol>
              <p className={s.more}>and seven more</p>
              <p><b>Which one would you play yourself?</b></p>
            </div>
            <p className={s.me}>number 3 sounds fun, lets do that</p>
            <div className={s.claude}>
              <p>Good pick. We build one piece at a time: first the snowy field, then the snowball, then the snowman.</p>
              <p><b>Shall I start?</b></p>
              <Spark />
            </div>
          </div>
          <div className={s.composer} aria-hidden>
            <p>Reply to Claude…</p>
            <div>
              <svg viewBox="0 0 20 20" {...line}><path d="M10 4v12M4 10h12" /></svg>
              <span className={s.send}><svg viewBox="0 0 20 20" {...line} strokeWidth={2}><path d="M10 16V4M5 9l5-5 5 5" /></svg></span>
            </div>
          </div>
        </div>
      </div>
      <figcaption className={s.small}>A redrawn chat from our own test, shortened. Your ideas will be different.</figcaption>
    </figure>
  );
}
