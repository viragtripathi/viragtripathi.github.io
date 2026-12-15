"""Generate the homepage, the three case studies and the licensing page."""
import json
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'content/portfolio.json').read_text())
BASE = 'https://viragtripathi.github.io/'
NOTICE, *LICENSE_SECTIONS = (ROOT/'LICENSE').read_text(encoding='utf-8').strip().split('\n\n')

ICONS = {
    'next': 'M4 12h16m-7-7 7 7-7 7',
    'more': 'M5 19 19 5M6 5h13v13',
    'down': 'M12 3v18m-7-7 7 7 7-7',
    'up': 'M12 21V3m-7 7 7-7 7 7',
    'play': 'M7 4.5 19 12 7 19.5Z',
    'pause': 'M8 5v14m8-14v14',
    'game': 'M8 6h8c3 0 4 2 5 7l1 5c0 2-2 3-4 1l-3-3H9l-3 3c-2 2-4 1-4-1l1-5c1-5 2-7 5-7ZM6 11h4m-2-2v4m7-1h.3M18 10h.3',
    'terminal': 'M4 5l7 7-7 7m9 0h7',
    'pin': 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    'book': 'M12 6C8 3 4 4 2 5v14c3-1 6-2 10 1 4-3 7-2 10-1V5c-2-1-6-2-10 1Zm0 0v14',
}


def icon(name):
    return (f'<svg class="icon i-{name}" aria-hidden="true" viewBox="0 0 24 24" '
            f'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
            f'stroke-linejoin="round"><path d="{ICONS[name]}"/></svg>')


def head(title, desc, path='', prefix=''):
    extras = '' if path else '''
<link rel="preload" as="image" href="assets/sun.webp">
<link rel="stylesheet" href="assets/orbit.css">
<script src="assets/worlds.js" defer></script>
<script src="assets/orbit.js" defer></script>
<script src="assets/solar.js" defer></script>
<script src="assets/pip.js" defer></script>'''
    return f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{BASE}{path}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{BASE}{path}">
<meta property="og:image" content="{BASE}assets/social-preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Virag Tripathi — From customer challenge to production.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0b0e">
<script src="{prefix}assets/theme.js"></script>
<link rel="icon" href="{prefix}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{prefix}assets/site.css">{extras}
<link rel="stylesheet" href="{prefix}assets/theme.css">
<script src="{prefix}assets/site.js" defer></script>
</head><body id="top"><a class="skip" href="#main">Skip to content</a>'''


def nav(prefix='', *, homepage=False):
    home = '' if homepage else f'{prefix}index.html'
    return f'''
<header class="site-header">
  <nav class="nav wrap" aria-label="Main navigation">
    <a class="brand" href="{home or '#top'}"><img src="{prefix}assets/favicon.svg" alt="" width="44" height="38">Virag Tripathi</a>
    <div class="nav-links" id="nav-links">
      <a href="{home}#work" data-section="work">Work</a>
      <a href="{home}#about" data-section="about">About</a>
      <a href="{home}#writing" data-section="writing">Writing</a>
      <a href="{BASE}journal/">Journal</a>
      <a href="{prefix}ai/index.html">AI Fieldbook</a>
      <a href="{prefix}resume.html">Resume {icon('more')}</a>
      <a class="engineer" href="{prefix}terminal.html" aria-label="Engineer mode" title="Engineer mode">{icon('terminal')}<span>Engineer mode</span></a>
    </div>
    <a class="play-link" href="{prefix}lab/index.html" aria-label="Play AI Lab">{icon('game')}<span><span class="play-verb">Play </span>AI Lab</span></a>
    <button type="button" data-theme-toggle aria-label="Switch to light mode"></button>
    <button class="menu" type="button" hidden aria-expanded="false" aria-controls="nav-links" aria-label="Open menu"><span></span><span></span></button>
  </nav>
  <div class="reading" aria-hidden="true"></div>
</header>'''


def footer(prefix=''):
    return f'''
<footer class="footer">
  <div class="wrap">
    <section class="contact" id="contact">
      <div><p class="kicker">Get in touch</p><h2>What are you <em>building?</em></h2></div>
      <a class="button" href="mailto:virag.tripathi@gmail.com">Email me {icon('more')}</a>
    </section>
    <div class="fineprint">
      <span>{icon('pin')} Tampa, FL <i></i> <span data-local-clock>Eastern Time</span></span>
      <div><a href="https://github.com/viragtripathi">GitHub</a><a href="https://www.linkedin.com/in/virag">LinkedIn</a>
      <a href="{prefix}resume.html">Resume</a><a href="{prefix}terminal.html">Engineer mode</a></div>
      <a class="to-top" href="#top" aria-label="Back to top">{icon('up')}</a>
    </div>
    <small class="rights">{e(NOTICE)} <a href="{prefix}licensing.html">Copyright &amp; Licensing</a></small>
  </div>
</footer></body></html>'''


def licensing_page():
    page = head('Copyright & Licensing — Virag Tripathi',
                'How to use the portfolio, AI Fieldbook and Pip’s AI Lab, and how to request permission for other uses.',
                'licensing.html') + nav()
    page += f'''
<main id="main" class="wrap licensing">
  <a class="text-link" href="index.html">← Portfolio</a>
  <h1>Copyright &amp; <em>Licensing</em></h1>
  <div class="license-meta">
    <p>{e(NOTICE)}</p>
    <a class="text-link" href="LICENSE" download="Virag-Tripathi-LICENSE.txt">Download license {icon('down')}</a>
  </div>'''
    # Each section of the plain-text license has a heading and a wrapped paragraph.
    for block in LICENSE_SECTIONS:
        heading, body = block.split('\n', 1)
        paragraph = e(' '.join(body.splitlines()))
        email = 'virag.tripathi@gmail.com'
        paragraph = paragraph.replace(email, f'<a href="mailto:{email}">{email}</a>')
        paragraph = paragraph.replace('GitHub Terms of Service',
            '<a href="https://docs.github.com/en/site-policy/github-terms/github-terms-of-service">GitHub Terms of Service</a>')
        page += f'\n  <section><h2>{e(heading)}</h2><p>{paragraph}</p></section>'
    return page + '\n</main>' + footer() + '\n'


def art(slug, prefix=''):
    return (f'<div class="art {slug}"><img src="{prefix}assets/cover-{slug}.svg" '
            f'width="800" height="450" alt=""></div>')


def project_links(key):
    return next(item['links'] for item in DATA['SHIP'] if item['k']==key)


tracing_guides = ' or '.join(f'<a class="text-link" href="{e(url)}">{e(label)}</a>'
                            for url,label in project_links('langchain-cockroachdb') if label.endswith(' tracing'))

CASES = [
 dict(slug='debezium',number='01',category='Data integration',title='A database connector.<br>An upstream contribution.',plain='Bringing CockroachDB into Debezium',intro='I built the CockroachDB source connector and JDBC sink support, giving data teams a familiar way to move changes into and out of CockroachDB.',result='Adopted upstream. Source and sink published on Confluent Hub.',role='Connector author · upstream contributor',stack='Java · Kafka Connect · changefeeds',outcome='Official Debezium connector',sections=[
 ('problem','The missing connection','''<p>CockroachDB had changefeeds. Data teams also had an existing ecosystem of Kafka Connect and Debezium tooling. Connecting those two worlds meant making CockroachDB changes work within the interfaces teams already operated.</p>'''),
 ('built','What I built','''<p>I wrote the CockroachDB connector from the first line of code and added CockroachDB support to the Debezium JDBC sink. The source streams changes out; the sink brings data in. Both were published on Confluent Hub.</p><p>The connector builds on an enriched changefeed envelope. I filed the original request in 2024 and worked with the product team; CockroachDB's CDC team delivered it in v25.2.</p>'''),
 ('engineering','The engineering behind the integration','''<p>The work crossed two codebases and their contracts: CockroachDB's changefeed representation and Debezium's connector ecosystem. Getting the envelope supported in the database was a prerequisite to building the connector on top of it.</p><p>I also published examples so developers could move from reading the documentation to running the integration.</p>'''),
 ('explore','Follow the data','''<p>See how a row change moves through CockroachDB, Debezium, and Kafka. My interactive walkthrough lets you inspect the pipeline, compare deployment modes, and step through a demo before running it yourself.</p><p><a class="button" href="debezium-explainer.html">Explore the integration</a></p>'''),
 ('try-it','Try it yourself','''<p>Start with a working CDC pipeline. My Debezium examples include Docker Compose setups for replication between CockroachDB clusters, migrations from PostgreSQL and Oracle, and streaming changes to Iceberg or Neo4j.</p><p>Each demo includes a script that starts the services, drives sample changes, and checks the results. Start with the CockroachDB-to-CockroachDB demo, then adapt it to your own evaluation.</p><p><a class="button" href="https://github.com/viragtripathi/debezium-cockroachdb-examples">Run the CDC demos <span aria-hidden="true">↗</span></a></p>'''),
 ('result','What changed','''<div class="outcome"><p>The Debezium project adopted the connector as an official integration, and it graduated out of incubating.</p></div><p>Teams can use CockroachDB through the Debezium ecosystem, with source code, documentation, examples, and packaged source and sink integrations available publicly.</p>''')],source='debezium-cockroachdb'),
 dict(slug='ai',number='02',category='AI developer experience',title='Your database.<br>Inside your coding assistant.',plain='Putting CockroachDB inside the developer workflow',intro='I built CockroachDB plugins for AI coding assistants, bringing database guidance and connected tools into the place developers already work.',result='Plugins, shared skills, and a published ChatGPT integration.',role='Plugin author · integration engineer',stack='MCP · agent skills · Python · Go',outcome='Published tools and integrations',sections=[
 ('problem','Keep the work in the developer workflow','''<p>Schema exploration, query tuning, and database operations usually require moving between an editor, documentation, and a database console. AI coding assistants offer a place to bring those workflows together, provided they have the right tools and database-specific guidance.</p>'''),
 ('built','What I built','''<p>I designed and built CockroachDB plugins for Claude Code, Cursor, GitHub Copilot, and OpenAI Codex. They combine integrations with a shared CockroachDB skills library. I authored the application development and local cluster skills and hardened the library for marketplace security review.</p><p>I worked with the Cloud engineering team on MCP capabilities needed for the plugin launch. The hosted CockroachDB Cloud MCP service is team-built; my work connects that service and its capabilities to developer workflows.</p><p>The ChatGPT plugin was approved in October 2026. David Joy and I co-authored the launch article, with Cloud engineering and OpenAI collaborators helping bring the integration through to release.</p>'''),
 ('engineering','Beyond a prompt and a connection','''<p>The integration has to behave correctly after installation: packaged resources must resolve, local stdio servers must start with the right configuration, and hosted tools must authenticate through OAuth. It also needs clear tool behavior and guidance suited to CockroachDB.</p><p>Alongside the plugins, I wrote the CockroachDB integration for Google's MCP Toolbox for Databases and worked with Google to get it merged. I also designed and maintain <code>langchain-cockroachdb</code>, covering vector and hybrid search, chat history, LangGraph checkpoints, and long-term memory.</p>'''),
 ('tracing','What did the agent retrieve?',f'''<p>When an answer goes wrong, I want to see what the database returned and what the model did with it. I validated tracing in LangSmith and Langfuse for applications using <code>langchain-cockroachdb</code>. I traced retrieval and model calls across multiple turns, checked token costs, and linked each user rating to the answer it covered.</p><p>Try the same conversation with {tracing_guides}.</p>'''),
 ('try-it','Try it yourself','''<p>Build a RAG chatbot, an agent that remembers across conversations, or a multi-tenant RAG application with my LangChain and CockroachDB starter kit.</p><p>The kit includes sample data, setup checks, and runnable tracks you can adapt. Run CockroachDB locally with Docker or use a Cloud cluster. An offline mode with stand-in models lets you explore the examples before adding a model provider API key.</p><p><a class="button" href="https://github.com/viragtripathi/langchain-cockroachdb-hackathon">Build your first AI app <span aria-hidden="true">↗</span></a></p>'''),
 ('result','See it in use','''<div class="outcome"><p>A developer can ask a plain-English question, inspect the schema, look at a query plan, and exercise a database workflow from their coding assistant.</p></div><p>The homepage includes a short recording of my Codex interaction with synthetic demo data: discovery, a bounded query, EXPLAIN, and a scratch write with UUID primary keys.</p><p><a href="../index.html#demo">Watch the Codex walkthrough →</a></p>''')],source='ai-coding-plugins'),
 dict(slug='ibm',number='03',category='Platform & partner engineering',title='From platform validation<br>to an IBM partnership.',plain='Taking CockroachDB onto IBM platforms',intro='I led the technical work to bring CockroachDB onto IBM LinuxONE and Power, connecting platform engineering with a partnership that reached customers.',result='Technical groundwork supporting IBM’s 2025 OEM agreement.',role='Technical lead · partner engineering',stack='s390x · ppc64le · distributed SQL',outcome='Platform support and certification',sections=[
 ('problem','Make the platform work first','''<p>My role connected partner conversations, technical validation, and engineering delivery. A platform partnership needs working software underneath it. For CockroachDB and IBM, that meant validating distributed SQL on IBM architectures and addressing the compatibility issues that surfaced along the way.</p>'''),
 ('built','What I led and built','''<p>I spearheaded the work from the first LinuxONE validation through official platform support and the IBM Power port. That engineering became part of the technical groundwork behind the OEM agreement IBM announced in October 2025.</p><p>I subsequently shipped the CockroachDB certification on IBM Power Systems and IBM Cloud, announced in May 2026. My contribution was the platform and technical enablement work within the broader IBM and Cockroach Labs partnership.</p>'''),
 ('replication','From Db2 and IMS to CockroachDB','''<p>I helped IBM add CockroachDB as a supported target in IBM InfoSphere Data Replication (IIDR). A bank can keep its system of record on the mainframe while a new application reads a replica in CockroachDB.</p><p>After the initial load, IIDR uses change data capture (CDC) to send inserts, updates, and deletes from Db2 and IMS to CockroachDB. The bank can keep the replica up to date without repeatedly copying entire tables.</p>'''),
 ('engineering','Where the interesting bugs live','''<p>Work across <code>s390x</code> and <code>ppc64le</code> exposed issues that a conventional deployment would not. I landed the ppc64le page-size fix in CockroachDB core, which shipped in v26.3.</p><p>Validating a cluster spanning IBM Z and x86 also surfaced a cross-architecture endianness problem in the vectorized engine. I filed it upstream with a workaround.</p><p>On the data side, I built an open-source pipeline connecting CockroachDB with IBM watsonx.data and Apache Iceberg, and presented that work at IBM's Tech Acceleration Workshop.</p>'''),
 ('result','Engineering that reached the field','''<div class="outcome"><p>The work progressed from platform validation to official support, certification, and customer business through IBM.</p></div><p>I presented CockroachDB on IBM platforms at IBM Think and IBM TechXchange and wrote about LinuxONE for the IBM Community. IBM also recognized me as an IBM Champion.</p>''')],source='ibm-platforms')]

INTRO = ('I build AI tools and data integrations with customers and partners, '
         'from the first architecture sketch to the code that ships.')
home = head('Virag Tripathi — From customer challenge to production.', INTRO) + nav(homepage=True)
home += f'''
<main id="main">
<section class="hero wrap">
  <div class="hero-copy">
    <div class="hello">
      <img src="assets/virag-portrait.jpg" width="52" height="52" alt="Virag Tripathi">
      <div><strong>Hi, I’m Virag.</strong><span>Principal, AI Ecosystems Engineer <b>·</b> Cockroach Labs</span></div>
    </div>
    <h1>From customer<br>challenge to<br><em>production.</em></h1>
    <p class="intro">{INTRO}</p>
    <div class="actions">
      <a class="button" href="#work">Explore my work {icon('down')}</a>
      <a class="button secondary" href="#demo">{icon('play')} Watch demo</a>
    </div>
  </div>
  <div class="sky" role="group" aria-label="Explore AI concepts and case studies">
    <div class="orbits" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="sun" aria-hidden="true">
      <img src="assets/sun.webp" width="1440" height="1440" fetchpriority="high" alt="">
      <canvas width="1" height="1"></canvas>
    </div>
    <div class="orbit-system" data-orbit="portfolio"></div>
    <a class="star ai" href="work/ai.html"><i></i>Applied AI {icon('more')}</a>
    <a class="star data" href="work/debezium.html"><i></i>Data systems {icon('more')}</a>
    <a class="star ibm" href="work/ibm.html"><i></i>IBM platforms {icon('more')}</a>
    <button class="motion" type="button" aria-label="Pause animation" hidden>{icon('pause')}{icon('play')}</button>
  </div>
</section>
<div class="wrap">
  <a href="lab/index.html" class="portal">
    <div class="pip" aria-hidden="true"></div>
    <div><span class="kicker">Interactive AI lab</span><h2>Teach Pip to <em>learn.</em></h2>
      <p>Train a tiny robot, spot its mistakes and explore how AI works in six playable missions.</p>
    </div>
    <span class="button">Play the game {icon('next')}</span>
  </a>
  <section class="section" id="work">
    <div class="section-head"><div><p class="kicker">Case studies</p><h2>Selected work</h2></div>
      <a href="#projects" class="text-link">All projects {icon('down')}</a>
    </div>
    <div class="cases">'''

card_titles = {
    'debezium': 'CockroachDB meets Debezium',
    'ai': 'A database in your AI assistant',
    'ibm': 'CockroachDB on IBM Z and Power',
}
for c in CASES:
    slug = c['slug']
    home += f'''
      <article class="case-card">
        <a class="card-link" href="work/{slug}.html">
          {art(slug)}
          <div class="card-copy"><span class="tag">{c['number']} / {e(c['category'])}</span>
            <h3>{card_titles[slug]}</h3><p>{c['intro']}</p>
            <span class="text-link">Read the story {icon('more')}</span>
          </div>
        </a>
      </article>'''
home += f'''
    </div>
    <div class="case-extra">
      <a href="work/debezium-explainer.html">Explore the CDC pipeline {icon('next')}</a>
      <a href="https://github.com/viragtripathi/debezium-cockroachdb-examples">Run the CDC demos {icon('more')}</a>
    </div>
  </section>
</div>
<section class="demo-section band" id="demo"><div class="wrap demo-grid">
  <div>
    <p class="kicker">Live walkthrough</p>
    <h2>Plain English.<br><em>Real queries.</em></h2>
    <p>Watch me use the CockroachDB plugin in Codex with synthetic demo data.</p>
    <ol class="demo-steps">
      <li><span>01</span>Explore the schema</li>
      <li><span>02</span>Query the data and inspect the plan</li>
      <li><span>03</span>Create, insert and verify with UUID keys</li>
    </ol>
    <a class="text-link" href="https://www.cockroachlabs.com/blog/cockroachdb-plugin-for-chatgpt-and-codex/">Read the launch story {icon('more')}</a>
  </div>
  <div>
    <video controls playsinline preload="none" poster="assets/codex-poster.jpg" aria-label="CockroachDB plugin in Codex">
      <source src="assets/codex-demo.mp4" type="video/mp4">
      <a href="assets/codex-demo.mp4">Download the recording.</a>
    </video>
    <details class="transcript"><summary>Video summary · 68 seconds · Silent</summary>
    <p>I ask Codex to explore the demo database and its table schema, read the five newest synthetic samples, and explain the query plan. I then ask it to create a scratch table with generated UUID primary keys, insert two synthetic notes, and read them back. The recording shows the tool responses and resulting data. Waiting time and a recovery detour are cut from this short edit.</p></details>
  </div>
</div></section>
<section class="section wrap" id="projects">
  <div class="section-head"><div><p class="kicker">Open source &amp; experiments</p><h2>Project archive</h2></div></div>
  <div class="archive-controls" role="group" aria-label="Filter projects" hidden>
    <button type="button" data-filter="all" aria-pressed="true">All work</button>
    <button type="button" data-filter="AI" aria-pressed="false">AI &amp; agents</button>
    <button type="button" data-filter="Data" aria-pressed="false">Data &amp; infrastructure</button>
    <button type="button" data-filter="Tools" aria-pressed="false">Developer tools</button>
  </div>
  <p id="archive-status" class="screen-reader" role="status"></p><div class="archive-grid">'''

archive=[
('langchain-cockroachdb','AI','LangChain + LangGraph','I built and maintain the CockroachDB integration for vector and hybrid search, chat history, checkpoints, and agent memory. I validated tracing with LangSmith and Langfuse.'),
('mcp-toolbox','AI','Google MCP Toolbox','I wrote the CockroachDB integration and worked with Google to merge it upstream.'),
('banko-ai','AI','Banko AI','A multi-agent banking assistant with RAG and memory on CockroachDB. Packaged for PyPI and Docker.'),
('peerdb-clickhouse','Data','CockroachDB → ClickHouse','A native PeerDB connector for CDC into ClickHouse. Validated with node failures during a full mirror.'),
('iidr','Data','IBM InfoSphere Data Replication','I helped enable CockroachDB as an IBM-supported target for change data capture from Db2 and IMS.'),
('airflow-cockroachdb','Data','Apache Airflow compatibility','A compatibility patch I maintain for running standard Airflow on CockroachDB, including scheduler retry handling.'),
('chaos-demo','AI','Resilient agents, under pressure','A multi-region experiment with LangGraph agents and a simulated region outage. Explore the demo and its source.'),
('vectordbbench','Data','VectorDBBench','I added CockroachDB support to the open-source vector database benchmark.'),
('tools','Tools','Tools for the work between','Schema and data exports, JDBC retries, and database diagnostics: crdb-dump, a JDBC wrapper, and an analyzer.'),
('redis-connect','Data','Redis Connect + Docker Extension','Built a CDC platform used by Fortune 100 customers and a Docker extension for local Redis Enterprise development.'),
('upstream','Tools','Upstream, beyond integrations','Core platform fixes, SQLAlchemy dialect work, documentation, and database bugs found through integration testing.')]
for key,cat,title,desc in archive:
    links=' · '.join(f'<a href="{e(u)}">{e(label)} ↗</a>' for u,label in project_links(key)[:3 if key == 'langchain-cockroachdb' else 2])
    home += f'<article class="archive-item" data-category="{cat}"><span class="tag">{cat}</span><h3>{e(title)}</h3><p>{e(desc)}</p><div>{links}</div></article>'
home += f'''
  </div>
</section>
<section class="band" id="about">
  <div class="wrap about">
    <div>
      <p class="kicker">About me</p><h2>In the field.<br><em>In the code.</em></h2>
      <p>My work spans sales engineering, solution architecture and applied AI. I like to sit with the customer, understand what’s getting in the way and write the code to test an idea together.</p>
      <p>At Redis, I reached 160% of my ARR goal in 2020 and brought in the most new logos in the Americas. At Cockroach Labs, I’ve led technical work across IBM, core banking, change data capture and AI partnerships.</p>
      <div class="actions">
        <a class="text-link" href="resume.html">Read my resume {icon('more')}</a>
        <a class="text-link" href="assets/virag-tripathi-resume.pdf?v=reinvent-2026" download>Download PDF {icon('down')}</a>
      </div>
    </div>
    <div>
      <ol class="career">
        <li><span>2026–present</span><div><b>Cockroach Labs</b>Principal, AI Ecosystems Engineer</div></li>
        <li><span>2024–2025</span><div><b>Cockroach Labs</b>Principal Solutions Architect</div></li>
        <li><span>2018–2024</span><div><b>Redis</b>Solutions Architect → Principal Field Engineer</div></li>
        <li><span>2000–2018</span><div><b>Early career</b>TIBCO · JetBlue · Delta · Cingular</div></li>
      </ol>
      <p class="recognition">IBM Champion · Cockroach Labs President’s Club · Redis CEO Award and President’s Club</p>
    </div>
  </div>
  <section class="wrap" id="field-work" aria-label="How I work">
    <div class="field-grid">
      <article><span class="tag">01 / Discover</span><h3>Agree on a test.</h3><p>Map the existing architecture with the customer and decide what a successful evaluation needs to prove.</p></article>
      <article><span class="tag">02 / Prove</span><h3>Build a working example.</h3><p>Put the difficult parts of a prototype in front of the people who will use it.</p></article>
      <article><span class="tag">03 / Deliver</span><h3>Stay through deployment.</h3><p>Work through blockers with engineering and bring field feedback into the product.</p></article>
    </div>
  </section>
</section>
<section class="section wrap" id="writing">
  <div class="section-head"><div><p class="kicker">Articles, talks &amp; judging</p><h2>Writing &amp; speaking</h2></div>
    <a class="text-link" href="https://medium.com/@virag.tripathi">More on Medium {icon('more')}</a>
  </div>
  <a class="fieldbook" href="ai/index.html">
    {icon('book')} <div><h3>AI Engineering Fieldbook</h3><p>Explore interactive lessons, coding labs and mock interviews.</p></div>
    {icon('next')}
  </a>
  <a class="fieldbook" href="ai/index.html#chatbot">
    {icon('play')} <div><h3>From numbers to ChatGPT</h3><p>Watch an 80-second story, then adjust a weight and build a reply one token at a time.</p></div>
    {icon('next')}
  </a>
  <a class="fieldbook" href="{BASE}journal/">
    {icon('book')} <div><h3>Family journal</h3><p>Read our family’s posts and try the interactive experiments.</p></div>
    {icon('next')}
  </a>
  <div class="writing-list">'''

features = [
    (10, 'Talk', *DATA['WRITING'][10][1:]),
    (0, 'Article', 'CockroachDB inside ChatGPT and Codex', 'Cockroach Labs · With David Joy'),
    (1, 'Article', 'Cross-cloud agents with Google MCP Toolbox', 'MCP Toolbox · With the Google team'),
    (2, 'Article', 'Distributed SQL on IBM LinuxONE', 'IBM Community'),
    (3, 'Article', 'From OLTP to the lakehouse with watsonx', 'Medium'),
    (4, 'Article', 'From vector search to durable AI agents', 'Medium'),
    (6, 'Talk', 'Resilient agents with intelligent memory', 'AWS re:Invent 2025'),
    (9, 'Judging', 'Build with Agentic Memory', 'CockroachDB × AWS Hackathon 2026'),
]
for n, kind, title, source in features:
    url = DATA['WRITING'][n][0]
    home += f'''
    <a href="{e(url)}"><span class="tag">{kind}</span><strong>{e(title)}</strong>
      <small>{e(source)}</small>{icon('more')}</a>'''
home += '</div></section></main>' + footer()
(ROOT/'index.html').write_text(home + '\n')
(ROOT/'licensing.html').write_text(licensing_page(), encoding='utf-8')

for i, c in enumerate(CASES):
    slug = c['slug']
    following = CASES[(i+1) % len(CASES)]
    page = head(c['plain']+' — Virag Tripathi', c['intro'], 'work/'+slug+'.html', '../') + nav('../')
    page += f'''
<main id="main" class="wrap story-page">
  <a class="back text-link" href="../index.html#work">← Selected work</a>
  <div class="case-hero">
    <div><p class="kicker">{c['number']} / {e(c['category'])}</p>
      <h1>{e(c['plain'])}</h1><p class="lead">{c['intro']}</p>
    </div>
    {art(slug, '../')}
  </div>
  <div class="case-meta"><div><b>My role</b>{c['role']}</div>
    <div><b>Technologies</b>{c['stack']}</div><div><b>Outcome</b>{c['outcome']}</div>
  </div>
  <div class="story">
    <aside aria-label="On this page"><span class="tag">In this story</span>'''
    for key, title, _ in c['sections']:
        page += f'\n      <a href="#{key}">{e(title)}</a>'
    page += '\n    </aside><div class="prose">'
    for key, title, body in c['sections']:
        page += f'\n      <section id="{key}"><h2>{e(title)}</h2>{body}</section>'
    links = ''.join(f'<a href="{e(url)}">{e(label)} {icon("more")}</a>' for url, label in project_links(c['source']))
    page += f'''
      <h2>Explore the work</h2><div class="resources">{links}</div>
      <a href="{following['slug']}.html" class="next-story">
        <div><span class="tag">Next case study</span><h3>{card_titles[following['slug']]}</h3></div>{icon('next')}
      </a>
    </div>
  </div>
</main>''' + footer('../')
    (ROOT/'work'/f'{slug}.html').write_text(page + '\n')
print('Built homepage, three case studies and licensing page.')
