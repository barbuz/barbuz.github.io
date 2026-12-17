<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { APPS } from '$lib/apps';
  import Wordmark from '$lib/Wordmark.svelte';

  // Delivery. Web3Forms turns the POST into an email; the access key is public
  // by design, the same way kekomago's is. A key belongs to one destination
  // address, so this one is not the kekomago key.
  const ACCESS_KEY = '868bb2b9-162b-4a76-a19d-d89b515b9b49';
  const ENDPOINT = 'https://api.web3forms.com/submit';
  const TO = 'leo.ghignone@gmail.com';
  const MAX = 1000;

  // The handoff an app uses to attach its log. The apps and this page share
  // barbuz.github.io, so localStorage crosses between them; see docs/NEW-APP.md.
  const LOG_KEY = 'barbuz_feedback_attachment';
  // The-stylus buffers 500 entries; a full one measures about 75 000 characters,
  // so this cap carries a complete log whole. It is not a limit of the service —
  // a text field of a few hundred KB is nothing to it — but a bound on what a
  // broken or hostile page could ask this one to POST.
  const LOG_MAX = 256 * 1024;
  // The head is the environment (version, URL, user agent); the tail is the
  // newest entries, which is where a crash sits.
  const LOG_HEAD = 4 * 1024;
  // An attachment belongs to the report being written now. Older than this and
  // it is another session's log, which would be a lie in the inbox.
  const LOG_TTL = 2 * 60 * 60 * 1000;

  // Two modes, and only one of them is a bug report. With no app there is no
  // bug to report, so the page is the note: no kind choice, no attachments.
  const KINDS = [
    { value: 'bug', label: 'report a bug' },
    { value: 'note', label: 'tell me something' }
  ] as const;

  type Kind = (typeof KINDS)[number]['value'];
  type Stage = 'form' | 'posted' | 'failed';

  /** What an app leaves behind for the form: the log it already builds. */
  type Attachment = { app: string; at: number; version: string; label: string; text: string };

  let stage = $state<Stage>('form');
  let kind = $state<Kind>('bug');
  let message = $state('');
  let email = $state('');
  let includeContext = $state(true);
  let log = $state<Attachment | null>(null);
  let includeLog = $state(true);
  let trap = $state('');
  let copyState = $state<'idle' | 'copied' | 'failed'>('idle');
  let copyKey = $state('Ctrl+C');
  let sending = $state(false);
  let app = $state('');
  // The lines that travel with a bug report. Placeholders rather than an empty
  // block: the page is prerendered, and filling three lines after hydration
  // would move the submit button under the reader's finger.
  let context = $state<string[]>(['browser: —', 'screen: —']);
  let panel: HTMLElement | undefined = $state();

  const meta = $derived(app ? (APPS[app] ?? null) : null);
  // The icon of a hosted app is served by that app, so it is absent in a local
  // build. Remember which slug failed rather than a boolean: changing the app
  // tries its icon again, with no reset to remember.
  let iconBroken = $state('');
  const isBug = $derived(!!app && kind === 'bug');
  const prompt = $derived(isBug ? 'what happened' : 'what do you want to tell me');
  const placeholder = $derived(
    isBug
      ? (meta?.placeholder ?? 'the map went blank after I added a third point')
      : 'this morning I saw a cloud that looked like a fox'
  );
  const lede = $derived(
    isBug
      ? "Say what you were doing and what you expected. If you leave your email below I'll let you know when the bug is fixed."
      : "Anything: something that you'd like to see, some question you have, what do you think about my apps, how your day has been so far."
  );
  const subject = $derived(app ? `feedback: ${app} (${isBug ? 'bug' : 'note'})` : 'feedback');
  const remaining = $derived(MAX - message.length);

  function report(withLog = true): string {
    const head = [`kind: ${isBug ? 'bug' : 'note'}`];
    if (app) head.unshift(`app: ${app}`);
    if (isBug && includeContext) head.push(...context);
    if (email.trim()) head.push(`reply to: ${email.trim()}`);
    let text = `${head.join('\n')}\n\n${message.trim()}`;
    if (withLog && isBug && includeLog && log) {
      const who = [log.app, log.version].filter(Boolean).join(' ');
      text += `\n\n--- ${log.label}${who ? ` (${who})` : ''} ---\n${log.text.trim()}\n--- end ---`;
    }
    return text + '\n';
  }

  // The mail route exists for pictures: a mailto: URL cannot carry the log, so
  // it goes without it, and the reader's mail client is the attachment UI.
  function mailtoHref(): string {
    return `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      report(false)
    )}`;
  }

  function size(text: string): string {
    const bytes = new TextEncoder().encode(text).length;
    return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
  }

  function age(at: number): string {
    const minutes = Math.round((Date.now() - at) / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  }

  /**
   * Keep a log that is over the cap readable rather than silently cut: its head
   * and its tail, with the size of the hole named in the middle, so the email
   * never looks complete when it is not.
   */
  function clip(text: string): string {
    if (text.length <= LOG_MAX) return text;
    // The tail keeps the budget the marker line does not spend, so the result
    // stays inside the cap.
    const tail = text.slice(text.length - (LOG_MAX - LOG_HEAD - 64));
    const cut = text.length - LOG_HEAD - tail.length;
    return `${text.slice(0, LOG_HEAD)}\n[... ${cut} characters clipped ...]\n${tail}`;
  }

  /** Read what an app left behind, or null if there is nothing usable. */
  function readLog(): Attachment | null {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(LOG_KEY);
    } catch {
      return null; // storage blocked: private mode, or cookies denied
    }
    if (!raw) return null;

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      clearLog();
      return null;
    }

    const value = parsed as Partial<Attachment>;
    const fresh = typeof value.at === 'number' && Date.now() - value.at < LOG_TTL;
    if (typeof value.text !== 'string' || !value.text.trim() || !fresh) {
      clearLog();
      return null;
    }

    return {
      app: typeof value.app === 'string' ? value.app.slice(0, 40) : '',
      at: value.at as number,
      version: typeof value.version === 'string' ? value.version.slice(0, 40) : '',
      label: typeof value.label === 'string' ? value.label.slice(0, 40) : 'log',
      text: clip(value.text)
    };
  }

  function clearLog() {
    try {
      localStorage.removeItem(LOG_KEY);
    } catch {
      /* nothing to clear when storage is unavailable */
    }
    log = null;
  }

  onMount(() => {
    const params = new URLSearchParams(location.search);

    const slug = (params.get('app') ?? '').toLowerCase();
    if (/^[a-z0-9-]{1,40}$/.test(slug)) app = slug;

    // The apps are same-origin, so a click from one sends its full URL. That is
    // the useful half of "which page", and it names the app when `?app=` is
    // absent. The hub and this page are not apps, so they name nothing.
    let from = '';
    if (document.referrer) {
      try {
        const url = new URL(document.referrer);
        if (url.origin === location.origin) {
          from = url.pathname + url.search;
          const first = url.pathname.split('/').filter(Boolean)[0] ?? '';
          if (!app && first && first !== 'feedback' && first !== 'thanks') app = first;
        }
      } catch {
        /* a malformed referrer is not worth a report of its own */
      }
    }

    // Only a named app has a log to hand over: the contract says the app passes
    // `?app=`, so a log with no app on the page belongs to another session.
    if (app) {
      const attached = readLog();
      if (attached && (!attached.app || attached.app === app)) log = attached;
    }

    context = [
      ...(from ? [`from: ${from}`] : []),
      `browser: ${navigator.userAgent}`,
      `screen: ${innerWidth}×${innerHeight}`
    ];

    copyKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘C' : 'Ctrl+C';

    if (params.get('sent') === '1') stage = 'posted';
  });

  async function focusPanel() {
    await tick();
    panel?.focus();
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (trap) {
      stage = 'posted';
      await focusPanel();
      return;
    }
    if (!message.trim()) return;

    sending = true;
    // A POST that hangs leaves the button saying "sending…" indefinitely, so it
    // gives up and hands the reader the copy fallback instead.
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 15000);
    try {
      const payload: Record<string, unknown> = {
        access_key: ACCESS_KEY,
        subject,
        from_name: 'barbuz feedback',
        botcheck: false,
        kind: isBug ? 'bug' : 'note'
      };
      if (app) payload.app = app;
      if (isBug && includeContext) payload.context = context.join('\n');
      if (email.trim()) payload.email = email.trim();
      payload.message = message.trim();
      if (isBug && includeLog && log) payload.log = log.text;

      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: stop.signal
      });
      const data = await res.json().catch(() => ({}));
      // Web3Forms answers 200 with `success: false` for a rejected submission,
      // so the body decides, not the status alone.
      if (!res.ok || !(data.success === true || String(data.success) === 'true')) {
        throw new Error(String(res.status));
      }
      clearLog();
      stage = 'posted';
      history.replaceState(null, '', '?sent=1');
    } catch {
      stage = 'failed';
    } finally {
      clearTimeout(timer);
      sending = false;
    }
    await focusPanel();
  }

  async function copyReport() {
    const text = report();
    try {
      await navigator.clipboard.writeText(text);
      copyState = 'copied';
    } catch {
      // No async clipboard (an older browser, or a non-secure context). The
      // hidden-textarea trick still reaches the real clipboard.
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      document.body.appendChild(area);
      area.select();
      copyState = document.execCommand('copy') ? 'copied' : 'failed';
      area.remove();
    }
    if (copyState === 'copied') setTimeout(() => (copyState = 'idle'), 2400);
  }

  // A blocked clipboard still leaves the report on the page, selected, so the
  // reader can copy it by hand.
  function selectAll(node: HTMLTextAreaElement) {
    node.focus();
    node.select();
  }
</script>

<svelte:head>
  <title>feedback — barbuz</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<!-- `face--barbuz` is the token scope, not a layout: it carries the palette and
     the atmosphere. The page sits outside the flip shell, like `/thanks`. -->
<div class="fb face--barbuz">
  <header class="fb__nav">
    <a href="/" class="fb__home"><Wordmark height={24} /></a>
  </header>

  <main class="fb__main">
    <span class="eyebrow">// no account, no tracking</span>
    <h1>feedback</h1>

    {#if stage === 'form'}
      <p class="fb__lede">{lede}</p>

      <form class="fb__form" onsubmit={submit}>
        {#if app}
          <fieldset class="kinds">
            <legend class="sr-only">what kind</legend>
            {#each KINDS as k}
              <label class="chip" class:chip--on={kind === k.value}>
                <input type="radio" name="kind" value={k.value} bind:group={kind} />
                <span>{k.label}</span>
              </label>
            {/each}
          </fieldset>

          {#if meta}
            <p class="appline">
              {#if iconBroken !== app}
                <img
                  src={meta.icon}
                  alt=""
                  width="24"
                  height="24"
                  onerror={() => (iconBroken = app)}
                />
              {/if}
              <span>{meta.name}</span>
            </p>
          {:else}
            <div class="field">
              <span class="field__label">app</span>
              <p class="app">{app}</p>
            </div>
          {/if}
        {/if}

        <div class="field">
          <label for="what">{prompt}</label>
          <textarea
            id="what"
            bind:value={message}
            maxlength={MAX}
            rows="6"
            required
            spellcheck="true"
            {placeholder}
          ></textarea>
          {#if remaining < 200}
            <span class="field__note" aria-live="polite">{remaining} characters left</span>
          {/if}
        </div>

        <div class="field">
          <label for="email">email <span class="field__opt">optional</span></label>
          <input
            id="email"
            type="email"
            bind:value={email}
            autocomplete="email"
            placeholder="only if you'd like a reply"
          />
        </div>

        <!-- Off-screen, not hidden: a bot fills it, a person never sees it. -->
        <div class="trap" aria-hidden="true">
          <label for="website">website</label>
          <input id="website" type="text" bind:value={trap} tabindex="-1" autocomplete="off" />
        </div>

        {#if isBug}
          <div class="field">
            <span class="field__label">attached</span>
            <pre class="ctx" class:ctx--off={!includeContext}>{context.join('\n')}</pre>
            <label class="tick">
              <input type="checkbox" bind:checked={includeContext} />
              <span>send these details with it</span>
            </label>

            {#if log}
              <div class="log">
                <div class="log__head">
                  <span class="log__name" class:log__name--off={!includeLog}>
                    {log.label}{log.app ? ` · ${log.app}` : ''}{log.version
                      ? ` ${log.version}`
                      : ''}
                  </span>
                  <span class="log__meta">{size(log.text)} · {age(log.at)}</span>
                  <button class="log__drop" type="button" onclick={clearLog}>remove</button>
                </div>
                <details class="log__peek">
                  <summary>preview</summary>
                  <pre>{log.text.trim()}</pre>
                </details>
                <label class="tick">
                  <input type="checkbox" bind:checked={includeLog} />
                  <span>send the log with it</span>
                </label>
              </div>
            {/if}
          </div>
        {/if}

        <p class="fb__hint">
          Screenshots can't come through this form. If a picture is the point,
          <a href={mailtoHref()}>send it by email</a>. This link will include the content you have
          filled above.
        </p>

        <div class="fb__actions">
          <button class="btn btn--solid" type="submit" disabled={sending}>
            {sending ? 'sending…' : 'send it'}
          </button>
          <button class="btn" type="button" onclick={copyReport}>
            {copyState === 'copied' ? 'copied' : 'copy instead'}
          </button>
        </div>

        <p class="fb__note">Delivered by Web3Forms. Nothing else is collected.</p>
      </form>

      <noscript>
        <p class="fb__note">
          The form needs JavaScript. You can still <a href={`mailto:${TO}`}>email me</a> — say which
          app, what happened, and what you were using.
        </p>
      </noscript>
    {:else if stage === 'posted'}
      <section class="panel" bind:this={panel} tabindex="-1" aria-live="polite">
        <h2>got it</h2>
        <p>
          I read everything that comes in, and I answer when I can. If you didn't leave an email it
          still gets read.
        </p>
        <div class="fb__actions">
          <a class="btn btn--solid" href="/#apps">the apps</a>
          <a class="btn" href="https://github.com/barbuz" target="_blank" rel="noopener"
            >GitHub ↗</a
          >
        </div>
      </section>
    {:else}
      <section class="panel" bind:this={panel} tabindex="-1" aria-live="polite">
        <h2>that didn't send</h2>
        <p>
          The form couldn't reach the server. Copy the report and send it to
          <a href={`mailto:${TO}`}>{TO}</a>.
        </p>
        <div class="fb__actions">
          <button class="btn btn--solid" type="button" onclick={copyReport}>
            {copyState === 'copied' ? 'copied' : 'copy the report'}
          </button>
          <button class="btn" type="button" onclick={() => (stage = 'form')}>back to the form</button>
        </div>
      </section>
    {/if}

    {#if copyState === 'failed'}
      <div class="field manual">
        <label for="manual">couldn't reach the clipboard — the report is selected, press {copyKey}</label>
        <textarea id="manual" readonly value={report()} use:selectAll></textarea>
      </div>
    {/if}
  </main>

  <footer class="foot fb__foot">
    <span>barbuz</span>
    <span
      ><a href="https://github.com/barbuz" target="_blank" rel="noopener">github.com/barbuz</a
      ></span
    >
    <span>© 2026</span>
  </footer>
</div>

<style>
  /* A single screen of content on a dead-end page, like `/thanks`: `dvh` tracks
     the mobile browser's collapsing chrome, which `vh` does not. */
  .fb {
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    background-color: var(--bg);
    color: var(--text);
    font-family: var(--font-body);
    padding: 0 4vw;
    /* The page is always the night face, so native controls (the checkbox, the
       textarea's scrollbar) should render dark too. */
    color-scheme: dark;
  }

  .fb__nav,
  .fb__main,
  .fb__foot {
    width: min(720px, 100%);
    margin: 0 auto;
  }

  .fb__nav {
    padding-top: 1.6rem;
  }

  .fb__home {
    display: inline-flex;
    text-decoration: none;
    border-radius: 4px;
  }

  .fb__home:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 4px;
  }

  .fb__main {
    padding: 3rem 0 2rem;
  }

  .fb__main h1 {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: clamp(3rem, 10vw, 6rem);
    line-height: 0.94;
    letter-spacing: -0.04em;
    margin: 0.5rem 0 0;
  }

  .fb__lede {
    max-width: 52ch;
    color: var(--muted);
    font-size: clamp(1rem, 1.5vw, 1.1rem);
    line-height: 1.6;
    margin: 1.2rem 0 0;
  }

  /* The form cannot submit without JS (it builds the report and the mailto),
     so without `html.js` it is replaced by the plain email line below rather
     than left as a button that does nothing. The gate is set pre-paint. */
  :global(html:not(.js)) .fb__form {
    display: none;
  }

  .fb__form {
    display: grid;
    gap: 1.7rem;
    margin-top: 2.6rem;
  }

  .kinds {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    border: 0;
    padding: 0;
    margin: 0;
  }

  .chip {
    position: relative;
    display: inline-flex;
    align-items: center;
    padding: 0.5rem 0.95rem;
    border: 1px solid var(--line);
    border-radius: 999px;
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    cursor: pointer;
    transition:
      color 0.2s ease,
      border-color 0.2s ease,
      background 0.2s ease;
  }

  .chip:hover {
    color: var(--text);
    border-color: var(--muted);
  }

  /* The input covers the chip so the whole pill is the hit target, and the
     native control is invisible but still the thing that is focused. */
  .chip input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
    margin: 0;
  }

  .chip:has(input:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }

  .chip--on {
    color: var(--text);
    border-color: var(--accent);
    background: var(--accent-soft);
  }

  .field {
    display: grid;
    gap: 0.55rem;
  }

  .field label,
  .field__label {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--muted);
  }

  .field__opt {
    text-transform: none;
    letter-spacing: 0.04em;
    opacity: 0.7;
  }

  .field__note {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    color: var(--muted);
  }

  /* The app the report is about. A value, not a control: the app names itself
     in the URL and the reader cannot drop it, so it reads as a fact. */
  .app {
    margin: 0;
    padding: 0.55rem 0.9rem;
    background: var(--surface-2);
    border: 1px solid var(--line);
    border-radius: 0.5rem;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 0.8rem;
  }

  /* The app's face, once the page knows which app it is: icon and name, no
     label and no box. The boxed slug is only for a slug this page cannot name. */
  .appline {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin: 0;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 0.8rem;
  }

  .appline img {
    display: block;
    border-radius: 0.35rem;
  }

  /* The one route that takes a picture. Sits just above the buttons, and
     carries the page prefix: a bare `.hint` is the persona toggle's label. */
  .fb__hint {
    margin: 0;
    max-width: 58ch;
    color: var(--muted);
    font-size: 0.84rem;
    line-height: 1.65;
  }

  .fb__hint a {
    color: var(--accent);
    text-underline-offset: 3px;
  }

  input[type='text'],
  input[type='email'],
  textarea {
    width: 100%;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 0.5rem;
    color: var(--text);
    font-family: var(--font-body);
    font-size: 1rem;
    line-height: 1.55;
    padding: 0.8rem 0.9rem;
    transition:
      border-color 0.2s ease,
      background 0.2s ease;
  }

  textarea {
    min-height: 10rem;
    resize: vertical;
  }

  input::placeholder,
  textarea::placeholder {
    color: var(--muted);
    opacity: 0.75;
  }

  input[type='text']:focus,
  input[type='email']:focus,
  textarea:focus {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
    border-color: var(--accent);
  }

  .ctx {
    margin: 0;
    padding: 0.75rem 0.9rem;
    background: var(--surface-2);
    border: 1px solid var(--line);
    border-radius: 0.5rem;
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 0.7rem;
    line-height: 1.7;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  /* Excluded, not hidden: the user should see what they are choosing to leave
     out, so the block stays legible rather than disappearing. */
  .ctx--off {
    opacity: 0.45;
    text-decoration: line-through;
    text-decoration-color: var(--line);
  }

  .tick {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    color: var(--muted);
    font-size: 0.86rem;
    cursor: pointer;
  }

  .tick input {
    accent-color: var(--accent);
    width: 1rem;
    height: 1rem;
    margin: 0;
  }

  /* The log an app handed over. It is a file the reader is about to send, so it
     gets its own frame: what it is, how big, how old, and a way to look. */
  .log {
    margin-top: 1rem;
    padding: 0.85rem 1rem 0.9rem;
    border: 1px solid var(--line);
    border-radius: 0.5rem;
  }

  .log__head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.5rem 0.75rem;
  }

  .log__name {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    letter-spacing: 0.06em;
    color: var(--text);
  }

  .log__name--off {
    opacity: 0.45;
    text-decoration: line-through;
    text-decoration-color: var(--line);
  }

  .log__meta {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    color: var(--muted);
  }

  .log__drop {
    margin-left: auto;
    padding: 0.1rem 0;
    border: 0;
    background: none;
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }

  .log__drop:hover {
    color: var(--accent);
  }

  .log__peek {
    margin: 0.55rem 0 0.7rem;
  }

  .log__peek summary {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--accent);
    cursor: pointer;
  }

  .log__peek pre {
    margin: 0.55rem 0 0;
    max-height: 12rem;
    overflow: auto;
    padding: 0.6rem 0.7rem;
    background: var(--surface-2);
    border-radius: 0.4rem;
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 0.68rem;
    line-height: 1.6;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .trap {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    overflow: hidden;
  }

  .fb__actions {
    display: flex;
    gap: 0.8rem;
    flex-wrap: wrap;
    margin-top: 0.4rem;
  }

  button.btn {
    cursor: pointer;
    appearance: none;
  }

  button.btn:disabled {
    opacity: 0.6;
    cursor: progress;
  }

  button.btn:focus-visible,
  a.btn:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }

  .panel {
    margin-top: 2rem;
    padding: 1.8rem;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 1rem;
    max-width: 54ch;
  }

  /* Focus is moved here after submit so a screen reader lands on the outcome;
     the panel is not an interactive control, so it takes no ring. */
  .panel:focus {
    outline: none;
  }

  .panel h2 {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: 1.7rem;
    letter-spacing: -0.02em;
    margin: 0;
  }

  .panel p {
    color: var(--muted);
    line-height: 1.65;
    margin: 0.7rem 0 0;
  }

  /* Prose links only: `.panel a` would out-specify `.btn--solid` and paint the
     button's label accent-on-accent. */
  .panel p a {
    color: var(--accent);
    text-underline-offset: 3px;
  }

  .fb__note {
    color: var(--muted);
    font-size: 0.9rem;
    line-height: 1.6;
    margin-top: 1.6rem;
  }

  .fb__note a {
    color: var(--accent);
    text-underline-offset: 3px;
  }

  .manual {
    margin-top: 1.6rem;
  }

  /* This label is a sentence, not a field name, so it does not take the
     uppercase mono treatment the rest of the labels use. */
  .manual label {
    text-transform: none;
    letter-spacing: 0.02em;
    font-size: 0.8rem;
    line-height: 1.5;
  }

  .fb__foot {
    width: min(720px, 100%);
    /* The top margin goes to the flex leftover, so a short state (a
       confirmation) keeps its footer on the floor of the screen. */
    margin: auto auto 0;
    padding-bottom: 2.4rem;
  }
</style>
