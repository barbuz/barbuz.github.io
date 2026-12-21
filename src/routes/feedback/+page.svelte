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

  // Two modes, and only one of them is a bug report.
  const KINDS = [
    { value: 'bug', label: 'report a bug' },
    { value: 'note', label: 'tell me something' }
  ] as const;

  type Kind = (typeof KINDS)[number]['value'];
  type Stage = 'form' | 'posted' | 'failed';

  /** What an app leaves behind for the form: the log it already builds. */
  type Attachment = { app: string; at: number; version: string; label: string; text: string };

  /** Anything a report can be about. The hub is one of them, and the default. */
  type Target = { slug: string; name: string; icon: string; placeholder: string };

  const HUB: Target = {
    slug: 'barbuz',
    name: 'barbuz',
    icon: '/icon-192.png',
    placeholder: 'I tried to report a bug but the bug reporter bugged the report'
  };

  const TARGETS: Target[] = [
    HUB,
    ...Object.entries(APPS).map(([slug, app]) => ({ slug, ...app }))
  ];

  let stage = $state<Stage>('form');
  let kind = $state<Kind>('bug');
  let message = $state('');
  let email = $state('');
  let includeContext = $state(true);
  // The handoff an app left behind, and the slug it belongs to. It travels with
  // that app only: switching the report to another app drops it rather than
  // sending one app's log under another's bug.
  let held = $state<{ for: string; data: Attachment } | null>(null);
  let includeLog = $state(true);
  // Whether a long log should go by the share sheet rather than a download.
  // Asked after mount: the page is prerendered, and a server has no pointer.
  let shareFirst = $state(false);
  // A sheet that refused once will refuse again: fall back to the download.
  let shareBroken = $state(false);
  // The phone fallback saves the log before the draft opens, so the hint can
  // stop asking for it once it is on disk.
  let savedLog = $state(false);
  let trap = $state('');
  let copyState = $state<'idle' | 'copied' | 'failed'>('idle');
  let copyKey = $state('Ctrl+C');
  let sending = $state(false);
  let app = $state(HUB.slug);
  let menuOpen = $state(false);
  let menu = $state<HTMLElement>();
  let trigger = $state<HTMLButtonElement>();
  // The lines that travel with a bug report. Placeholders rather than an empty
  // block: the page is prerendered, and filling three lines after hydration
  // would move the submit button under the reader's finger.
  let context = $state<string[]>(['browser: —', 'screen: —']);
  let panel: HTMLElement | undefined = $state();

  const info = $derived<Target | null>(
    app === HUB.slug ? HUB : (APPS[app] ? { slug: app, ...APPS[app] } : null)
  );
  // An app the page cannot name still names itself: the URL is the truth, and a
  // slug missing from `apps.ts` must not become a report about the hub.
  const name = $derived(info?.name ?? app);
  const icon = $derived(info?.icon ?? '');
  // A hosted app serves its own icon, so it is missing in a local build. A list
  // of slugs rather than flags: the menu shows every app, and the chip shows one.
  let iconBroken = $state<string[]>([]);
  const iconFailed = (slug: string) => iconBroken.includes(slug);
  const failIcon = (slug: string) => (iconBroken = [...iconBroken, slug]);
  const targets = $derived(
    TARGETS.some((t) => t.slug === app)
      ? TARGETS
      : [{ slug: app, name: app, icon: '', placeholder: '' }, ...TARGETS]
  );
  const log = $derived(held && held.for === app ? held.data : null);
  // The log as a file, so the name is a real download and not a script that
  // assembles one on click. One URL per attachment, revoked with it.
  let logFile = $state('');
  $effect(() => {
    if (!log) return;
    const url = URL.createObjectURL(new Blob([log.text], { type: 'text/plain;charset=utf-8' }));
    logFile = url;
    return () => URL.revokeObjectURL(url);
  });
  const isBug = $derived(kind === 'bug');
  const prompt = $derived(isBug ? 'what happened' : 'what do you want to tell me');
  const placeholder = $derived(
    isBug
      ? (info?.placeholder ?? 'the map went blank after I added a third point')
      : 'this morning I saw a cloud that looked like a fox'
  );
  const lede = $derived(
    isBug
      ? "Say what you were doing and what you expected. If you leave your email below I'll let you know when the bug is fixed."
      : "Anything: something that you'd like to see, some question you have, what do you think about my apps, how has your day been so far."
  );
  const subject = $derived(`feedback: ${name} (${isBug ? 'bug' : 'note'})`);
  const remaining = $derived(MAX - message.length);

  /**
   * The report as it arrives in the inbox: what the reader wrote first, then a
   * rule, then what came with it. The same text feeds the POST, the copy button
   * and the mailto, so the three cannot drift.
   */
  function report(withLog = true): string {
    const attached = [`app: ${name}`, `kind: ${isBug ? 'bug' : 'note'}`];
    if (isBug && includeContext) attached.push(...context);

    let text = `${message.trim()}\n\n-----\n\n${attached.join('\n')}`;
    if (withLog && isBug && includeLog && log) {
      const who = [log.app, log.version].filter(Boolean).join(' ');
      text += `\n\n--- ${log.label}${who ? ` (${who})` : ''} ---\n${log.text.trim()}\n--- end ---`;
    }
    return text + '\n';
  }

  /**
   * The mail route exists for pictures, and a `mailto:` URL is the only way to
   * one. The log rides in the body while it fits: every app's snapshot does, and
   * a map's diagnostic with a handful of points does. Past the ceiling the mail
   * handler truncates the URL, which loses the log without saying so, and the
   * platform decides how to keep it. A desktop mail client can only be handed a
   * body, so the log is downloaded on the same click and the draft says to
   * attach it. A phone has a share sheet, which carries the file itself.
   */
  const MAIL_MAX = 1800;
  // There is no download-finished event, so this is a guess at how long the
  // browser needs to take the file before the mail app takes the page.
  const SAVE_WAIT = 700;
  const LOG_NOTE =
    '[the log was too long to put in this link: attach the downloaded log file before sending]';

  function mailtoUrl(text: string): string {
    return `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  }

  function logAsFile(): File | null {
    if (!log || typeof File === 'undefined') return null;
    return new File([log.text], fileName(log, app), { type: 'text/plain;charset=utf-8' });
  }

  function canShareLog(): boolean {
    const file = logAsFile();
    return !!file && typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [file] });
  }

  function saveLog(): void {
    if (!logFile) return;
    const link = document.createElement('a');
    link.href = logFile;
    link.download = log ? fileName(log, app) : 'log.txt';
    link.click();
  }

  /**
   * `inline` puts the log in the body, `download` saves it on the mail click,
   * `share` hands the file to the share sheet, `wait` saves it and opens the
   * draft a moment later. The href is the mail route in all four: it is what the
   * link does with no JavaScript, and what a second tap does once the log is
   * saved.
   */
  function mail(): {
    href: string;
    mode: 'inline' | 'download' | 'share' | 'wait';
    label: string;
    hint: string;
    text: string;
  } {
    const body = report(false);
    const withLog = isBug && includeLog && log ? mailtoUrl(report(true)) : null;
    if (withLog && withLog.length <= MAIL_MAX) {
      return {
        href: withLog,
        mode: 'inline',
        label: 'send it by email',
        hint: 'The link carries what you filled in above, the log included.',
        text: report(true)
      };
    }

    const dropped = withLog !== null;
    const href = mailtoUrl(dropped ? `${body}\n${LOG_NOTE}\n` : body);
    if (!dropped) {
      return {
        href,
        mode: 'inline',
        label: 'send it by email',
        hint: 'This link will include the content you have filled above.',
        text: body
      };
    }
    if (shareFirst && !shareBroken && canShareLog()) {
      return {
        href,
        mode: 'share',
        label: 'share it',
        hint: 'The log is too long for a mail link, so it goes with the share sheet — pick your mail app there and it arrives attached.',
        text: body
      };
    }
    // A phone with no file share to hand to: save the log first and open the
    // draft once the browser has taken it. The wait is a guess, so the hint
    // names what happened, and a second tap opens the draft with no download.
    if (shareFirst) {
      const refused = "The share sheet wouldn't take the file";
      const reason = shareBroken ? refused : 'The log is too long for a mail link';
      return {
        href,
        mode: 'wait',
        label: 'send it by email',
        hint: savedLog
          ? `${reason}, so the log is saved — attach it to the draft.`
          : `${reason}, so it saves first and the draft opens a moment later — attach the file.`,
        text: body
      };
    }
    return {
      href,
      mode: 'download',
      label: 'send it by email',
      hint: 'The log is too long for a mail link, so it downloads when you click — attach it to the draft.',
      text: body
    };
  }

  async function mailTapped(event: MouseEvent): Promise<void> {
    const link = mail();
    if (link.mode === 'download') {
      saveLog();
      return;
    }
    if (link.mode === 'wait') {
      // Saved already: the anchor is a plain mail link from here.
      if (savedLog) return;
      event.preventDefault();
      saveLog();
      savedLog = true;
      setTimeout(() => (location.href = link.href), SAVE_WAIT);
      return;
    }
    if (link.mode !== 'share') return;
    const file = logAsFile();
    if (!file) return;
    event.preventDefault();
    try {
      await navigator.share({ files: [file], title: subject, text: link.text });
    } catch (error) {
      // A cancelled sheet is a decision, not a failure.
      if ((error as DOMException)?.name === 'AbortError') return;
      // No share target, or the browser refused the file — Chrome on Android
      // answers canShare with a yes and then says no. Take the route a phone
      // with no share gets, in the same tap: save the log, then the draft.
      shareBroken = true;
      savedLog = true;
      saveLog();
      setTimeout(() => (location.href = link.href), SAVE_WAIT);
    }
  }

  function size(text: string): string {
    const bytes = new TextEncoder().encode(text).length;
    return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
  }

  /** `the-stylus-diagnostic-log-2026-12-18.txt`: the app, what it is, when. */
  function fileName(attachment: Attachment, fallback: string): string {
    const slug = (text: string) =>
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const when = new Date(attachment.at).toISOString().slice(0, 10);
    return [slug(attachment.app || fallback) || 'log', slug(attachment.label) || 'log', when].join(
      '-'
    ) + '.txt';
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
    held = null;
  }

  /**
   * Point the page at another target. The log is the part that needs care: it
   * was written about one app, so it stays with that app. It is kept in memory
   * (switching back finds it again) but taken out of storage, so a reload cannot
   * hand one app's log to another's report.
   */
  /**
   * Write the shareable state back to the URL: which app, and which mode. The
   * default mode is left out, so a bare `?app=<slug>` still means a bug report.
   */
  function syncUrl() {
    const params = new URLSearchParams();
    if (app) params.set('app', app);
    if (kind !== 'bug') params.set('kind', kind);
    const query = params.toString();
    history.replaceState(null, '', query ? `?${query}` : location.pathname);
  }

  function setKind(value: Kind) {
    kind = value;
    syncUrl();
  }

  function choose(slug: string) {
    menuOpen = false;
    // The chosen item is about to leave the DOM, so focus would fall to the
    // body. The chip is where the reader came from and where the result shows.
    trigger?.focus();
    if (slug === app) return;
    app = slug;
    syncUrl();
    if (held && held.for !== slug) {
      try {
        localStorage.removeItem(LOG_KEY);
      } catch {
        /* storage blocked: nothing to clear */
      }
    }
  }

  async function toggleMenu() {
    menuOpen = !menuOpen;
    if (!menuOpen) return;
    await tick();
    const current = menu?.querySelector<HTMLElement>('[aria-checked="true"]');
    (current ?? menu?.querySelector<HTMLElement>('button'))?.focus();
  }

  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    trigger?.focus();
  }

  function menuKeys(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = [...(menu?.querySelectorAll<HTMLElement>('button') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    items[(at + step + items.length) % items.length]?.focus();
  }

  // A menu that stays open while the reader taps elsewhere is a menu in the way.
  // Capture phase, because the click that opened it has already been dispatched
  // by the time this listener exists.
  $effect(() => {
    if (!menuOpen) return;
    const away = (event: MouseEvent) => {
      const node = event.target as Node;
      if (!menu?.contains(node) && !trigger?.contains(node)) menuOpen = false;
    };
    document.addEventListener('click', away, true);
    return () => document.removeEventListener('click', away, true);
  });

  onMount(() => {
    const params = new URLSearchParams(location.search);

    const slug = (params.get('app') ?? '').toLowerCase();
    if (/^[a-z0-9-]{1,40}$/.test(slug)) app = slug;

    // `?kind=note` opens the page asking for something rather than reporting
    // something, which is what a link from an app's "say hello" would want.
    const asked = params.get('kind');
    if (KINDS.some((k) => k.value === asked)) kind = asked as Kind;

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
          if (!slug && first && first !== 'feedback' && first !== 'thanks') app = first;
        }
      } catch {
        /* a malformed referrer is not worth a report of its own */
      }
    }

    // A log belongs to the app that wrote it. One that does not name its app is
    // only trusted when the URL named one, so it cannot follow a reader to a
    // report about something else.
    const attached = readLog();
    if (attached) {
      const owner = attached.app || (params.has('app') ? app : '');
      if (owner) held = { for: owner, data: attached };
    }

    context = [
      ...(from ? [`opened from: ${from}`] : []),
      `browser: ${navigator.userAgent}`,
      `screen: ${innerWidth}×${innerHeight}`
    ];

    copyKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘C' : 'Ctrl+C';
    // A phone's share sheet can carry the log as a file; a desktop's mail client
    // cannot, and gets the download instead.
    shareFirst = matchMedia('(hover: none) and (pointer: coarse)').matches;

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
      // One field carries the whole report, in the order it should be read: the
      // message, then the attached detail. Split across fields the service would
      // print them in its own order, which puts the log above the sentence that
      // explains it. `subject` and `email` are the service's own fields.
      const payload: Record<string, unknown> = {
        access_key: ACCESS_KEY,
        subject,
        from_name: 'barbuz feedback',
        botcheck: false,
        message: report()
      };
      if (email.trim()) payload.email = email.trim();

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

{#snippet chip()}
  {#if icon && !iconFailed(app)}
    <img
      class="pick__icon"
      src={icon}
      alt=""
      width="48"
      height="48"
      onerror={() => failIcon(app)}
    />
  {/if}
  <span class="pick__name">{name}</span>
{/snippet}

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
    <h1 class="fb__title">
      feedback for
      <span class="pick">
        {#if stage === 'form'}
          <button
            class="pick__btn"
            type="button"
            bind:this={trigger}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onclick={toggleMenu}
          >
            {@render chip()}
            <span class="sr-only">— change app</span>
            <svg class="pick__caret" viewBox="0 0 10 6" aria-hidden="true">
              <path d="M1 1l4 4 4-4" />
            </svg>
          </button>
        {:else}
          <!-- Nothing left to change once it is sent: the chip is the record of
               what the report was about, so it loses the outline and the menu. -->
          <span class="pick__flat">{@render chip()}</span>
        {/if}

        {#if menuOpen}
          <div
            class="pick__menu"
            role="menu"
            aria-label="which app"
            tabindex="-1"
            bind:this={menu}
            onkeydown={menuKeys}
          >
            {#each targets as target (target.slug)}
              <button
                class="pick__item"
                class:pick__item--on={target.slug === app}
                type="button"
                role="menuitemradio"
                aria-checked={target.slug === app}
                onclick={() => choose(target.slug)}
              >
                {#if target.icon && !iconFailed(target.slug)}
                  <img
                    src={target.icon}
                    alt=""
                    width="24"
                    height="24"
                    onerror={() => failIcon(target.slug)}
                  />
                {:else}
                  <span class="pick__blank" aria-hidden="true"></span>
                {/if}
                <span class="pick__label">{target.name}</span>
                {#if target.slug === HUB.slug}
                  <span class="pick__sub">the hub, or anything else</span>
                {/if}
              </button>
            {/each}
          </div>
        {/if}
      </span>
    </h1>

    {#if stage === 'form'}
      <form class="fb__form" onsubmit={submit}>
        <!-- The mode first, then the sentence it decides: the lede is the only
             copy on the page that changes with the choice, so it cannot sit
             above the control that changes it. -->
        <div class="fb__intro">
          <fieldset class="kinds">
            <legend class="sr-only">what kind</legend>
            {#each KINDS as k}
              <label class="chip" class:chip--on={kind === k.value}>
                <input
                  type="radio"
                  name="kind"
                  value={k.value}
                  checked={kind === k.value}
                  onchange={() => setKind(k.value)}
                />
                <span>{k.label}</span>
              </label>
            {/each}
          </fieldset>

          <p class="fb__lede">{lede}</p>
        </div>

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
                  <a
                    class="log__name"
                    class:log__name--off={!includeLog}
                    href={logFile || undefined}
                    download={fileName(log, app)}
                    title="download the log as a text file"
                  >
                    {log.label}{log.app ? ` · ${log.app}` : ''}{log.version
                      ? ` ${log.version}`
                      : ''}
                    <span class="sr-only">(download)</span>
                  </a>
                  <span class="log__meta">{size(log.text)} · {age(log.at)}</span>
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
          <a href={mail().href} onclick={mailTapped}>{mail().label}</a>. {mail().hint}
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

  /* The title is a sentence with a control in it: "feedback for" and then the
     app, which is the one thing on this page the reader can change. It wraps as
     a sentence, not as two blocks, so a long app name moves the chip down a line
     instead of squeezing it. */
  .fb__main h1 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.1em 0.3em;
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: clamp(2.6rem, 8vw, 4.2rem);
    line-height: 1;
    letter-spacing: -0.04em;
    margin: 0.5rem 0 0;
  }

  .pick {
    position: relative;
    display: inline-flex;
    /* The menu is positioned against this box, so it must not be clipped by the
       title's line box. */
    max-width: 100%;
  }

  /* Outlined in the accent, not the hairline: a border that says "this is a
     control" has to carry meaning, and the hairline is deliberately below 3:1. */
  .pick__btn,
  .pick__flat {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    padding: 0.1em 0.45em 0.1em 0.22em;
    background: transparent;
    border: 1px solid var(--accent);
    border-radius: 0.24em;
    color: var(--text);
    font: inherit;
    font-size: 0.52em;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }

  .pick__btn {
    cursor: pointer;
    transition: background-color 0.2s ease;
  }

  /* The same box once there is nothing to choose: the border goes, the padding
     stays, so the title does not move between the form and the confirmation. */
  .pick__flat {
    border-color: transparent;
  }

  .pick__btn:hover,
  .pick__btn[aria-expanded='true'] {
    background: var(--accent-soft);
  }

  .pick__btn:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 4px;
  }

  .pick__icon {
    display: block;
    width: 0.86em;
    height: 0.86em;
    border-radius: 0.14em;
  }

  .pick__caret {
    width: 0.3em;
    height: 0.18em;
    fill: none;
    stroke: var(--accent);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .pick__menu {
    position: absolute;
    top: calc(100% + 0.5rem);
    left: 0;
    z-index: 20;
    min-width: 15rem;
    padding: 0.35rem;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 0.6rem;
    box-shadow: 0 18px 40px rgb(0 0 0 / 0.5);
    /* Reset what the title imposes: the menu is body text, not display type. */
    font-family: var(--font-body);
    font-size: 0.95rem;
    font-weight: 400;
    letter-spacing: normal;
    line-height: 1.3;
  }

  .pick__item {
    display: grid;
    grid-template-columns: 24px 1fr;
    align-items: center;
    gap: 0.1rem 0.65rem;
    width: 100%;
    padding: 0.45rem 0.55rem;
    background: none;
    border: 0;
    border-radius: 0.4rem;
    color: var(--muted);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .pick__item img {
    grid-row: span 2;
    display: block;
    border-radius: 0.3rem;
  }

  .pick__blank {
    width: 24px;
    height: 24px;
  }

  .pick__item:hover {
    background: var(--surface-2);
    color: var(--text);
  }

  .pick__item:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }

  .pick__item--on {
    background: var(--accent-soft);
    color: var(--text);
  }

  .pick__sub {
    grid-column: 2;
    color: var(--muted);
    font-size: 0.72rem;
  }

  .fb__intro {
    display: grid;
    gap: 0.9rem;
    justify-items: start;
  }

  .fb__lede {
    max-width: 52ch;
    color: var(--muted);
    font-size: clamp(1rem, 1.5vw, 1.1rem);
    line-height: 1.6;
    margin: 0;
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
    margin-top: 1.2rem;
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
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }

  .log__name:hover {
    color: var(--accent);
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
