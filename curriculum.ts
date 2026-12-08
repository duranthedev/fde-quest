export type Lesson = { title: string; text: string; example: string; source: 'roadmap' | 'anthropic' }
type Quiz = [question: string, options: string[], answer: number, hint: string]
type Rubric = [focus: string, keywords: RegExp, tip: string]

export type Stage = {
  name: string; summary: string; badge: string; lessons: Lesson[]; quiz: Quiz[];
  client: string; situation: string; replies: [string, string, string]; rubric: [Rubric, Rubric, Rubric];
  pipeline: [string, string, string]; distractor: string; boss: Quiz;
}

export const sources = {
  roadmap: { label: 'Forward deployed engineer roadmap', url: 'https://roadmap.sh/forward-deployed-engineer' },
  anthropic: { label: 'Anthropic Academy', url: 'https://anthropic.skilljar.com/' },
}

export const stages: Stage[] = [
  {
    name: 'Foundations', summary: 'Think like an FDE and turn messy asks into measurable outcomes.', badge: 'Field ready',
    lessons: [
      { title: 'What an FDE actually does', text: 'An FDE works alongside customers to turn product capabilities into working solutions. Unlike a handoff-oriented consultant, an FDE builds, deploys, and learns from how people use the result.', example: 'Instead of promising a dashboard, shadow an analyst, build the smallest useful report, and measure how long the workflow takes before and after.', source: 'roadmap' },
      { title: 'Define the outcome first', text: 'A feature is not an outcome. Write down who has the problem, the current baseline, and a target you can observe. Agree on how to measure it before building.', example: '“Reduce median triage time from eight minutes to four for the support pilot” is testable; “make triage smarter” is not.', source: 'roadmap' },
      { title: 'Close the feedback loop', text: 'Deliver small increments. Write down surprising feedback, decide whether it changes the plan, then show the customer what you learned and what happens next.', example: 'Ask three pilot users to walk through a real task; compare observed behavior against the workflow your prototype assumes.', source: 'roadmap' },
    ],
    quiz: [
      ['What should you agree on before building?', ['A success metric and baseline', 'A frontend framework', 'A full feature list'], 0, 'Choose an observable outcome before choosing an implementation.'],
      ['What makes an FDE different from a handoff-only consultant?', ['An FDE never scopes work', 'An FDE also builds and validates in use', 'An FDE only works remotely'], 1, 'FDEs own the gap between a solution on paper and a working deployment.'],
      ['What makes a pilot useful?', ['Releasing to everyone', 'No changes after kickoff', 'Testing assumptions with real users'], 2, 'The pilot should reveal where your assumptions are wrong.'],
    ],
    client: 'Maya', situation: 'Our support leads want an AI dashboard by Friday. I’m not sure why the queue keeps getting longer.', replies: ['Manual triage takes eight minutes per case and the billing queue is the worst.', 'Two leads can pilot it if it fits into their existing workflow.', 'We can compare median triage times at the end of the week.'],
    rubric: [['Establish a baseline', /baseline|current|today|how long|time|triage/i, 'Ask how the workflow works today and how long it takes.'], ['Limit the pilot', /pilot|small|billing|support|one queue/i, 'Pick one queue and identify its pilot users.'], ['Define success', /metric|target|median|reduc|measure/i, 'Name a metric and a target the customer can verify.']],
    pipeline: ['User workflow', 'Pilot solution', 'Outcome metric'], distractor: 'Full rollout',
    boss: ['The customer says the new dashboard isn’t helping and wants to cancel. What do you do first?', ['Add three new widgets', 'Ask them to walk through a failed task and check the agreed metric', 'Point out that the dashboard shipped on time'], 1, 'Confirm the actual failure before deciding whether to adjust the solution.'],
  },
  {
    name: 'APIs and integrations', summary: 'Connect systems without making failures worse.', badge: 'Integration specialist',
    lessons: [
      { title: 'Read the API contract', text: 'Identify the request method, URL, authentication, required fields, and response shape. Treat status codes as signals, and validate fields you rely on at the integration boundary.', example: 'A 401 indicates an authentication problem; retrying the same credentials will not fix it.', source: 'roadmap' },
      { title: 'Make retries safe', text: 'Use timeouts. Retry transient failures only when the operation is safe or the provider supports idempotency. Back off and respect Retry-After when present.', example: 'Use the same idempotency key for repeated attempts to create the same invoice.', source: 'roadmap' },
      { title: 'Handle webhook delivery', text: 'Verify signatures using the provider’s documented scheme, acknowledge promptly, and deduplicate by event ID. Process asynchronously where appropriate.', example: 'Store the event ID with the job so a duplicate delivery does not create a second support ticket.', source: 'roadmap' },
    ],
    quiz: [
      ['How should you treat a 429?', ['Ignore it', 'Retry immediately forever', 'Respect Retry-After and back off'], 2, '429 means the caller is being rate limited.'],
      ['What protects a create request from duplicates across retries?', ['A stable idempotency key', 'A different payload every time', 'A longer URL'], 0, 'Reuse the key for the same logical operation.'],
      ['What should a webhook consumer assume?', ['All events arrive once and in order', 'Deliveries may be duplicated', 'A successful response means processing finished'], 1, 'Design for duplicate events and check ordering guarantees.'],
    ],
    client: 'Theo', situation: 'Our CRM sync is creating duplicate tickets after timeouts. Can we just retry less?', replies: ['Our worker sends a create call; if the response times out, it tries again.', 'The provider supports idempotency keys, and we have a stable record ID.', 'We can compare the count of duplicate tickets before and after enabling the change.'],
    rubric: [['Trace the failure', /timeout|logs|trace|duplicate/i, 'Find where the duplicate is introduced, including what a timeout means.'], ['Scope a safe change', /idempoten|dedup|stable|event id/i, 'Use a stable key for each logical create operation.'], ['Prove the fix', /measure|duplicate|test|verify/i, 'Test repeated delivery and track duplicate records in the pilot.']],
    pipeline: ['Webhook receiver', 'Deduplicating worker', 'CRM API'], distractor: 'Manual spreadsheet',
    boss: ['A vendor rate-limits your sync after a deployment. What’s the best immediate response?', ['Increase parallelism', 'Disable authentication', 'Reduce concurrency and back off using the vendor’s guidance'], 2, 'Reduce pressure on the dependency and preserve recoverable work.'],
  },
  {
    name: 'Data and AI', summary: 'Build grounded AI workflows and evaluate the results.', badge: 'AI evaluator',
    lessons: [
      { title: 'Look at the data first', text: 'Check data shape, missing values, duplication, sensitive fields, and access boundaries before choosing a model. Good data reduces ambiguity a prompt cannot fix.', example: 'A support bot should only retrieve articles that the requesting user is authorized to read.', source: 'roadmap' },
      { title: 'Ground model outputs', text: 'Retrieve relevant, authorized context and supply it with the request. Ask for citations and define a fallback when evidence is missing. Grounding improves traceability but does not guarantee correctness.', example: 'Answer with a policy link when one exists; otherwise route the question to a specialist.', source: 'anthropic' },
      { title: 'Evaluate before you scale', text: 'Keep a set of representative inputs and expected properties. Compare changes on the same set, including edge cases and cases where the system should abstain.', example: 'Score whether an answer is supported by the cited document, not just whether it sounds plausible.', source: 'anthropic' },
    ],
    quiz: [
      ['What should the assistant do when it cannot find supporting evidence?', ['Invent a likely policy', 'Abstain or escalate', 'Remove citations'], 1, 'A safe fallback is more useful than a confident unsupported answer.'],
      ['What defines a useful evaluation set?', ['Typical and difficult cases with expectations', 'Only examples the system already got right', 'A list of model names'], 0, 'Use representative data and edge cases.'],
      ['Where should document permissions be enforced?', ['In the answer formatting only', 'Only after the model generates an answer', 'Before documents are supplied to the model'], 2, 'Keep unauthorized records out of model context.'],
    ],
    client: 'Alina', situation: 'Our internal policy assistant sounds confident, but employees say its answers aren’t always right.', replies: ['The bad answers are usually for policies that changed recently or aren’t in the index.', 'HR can give us approved policy documents and examples of questions that should be escalated.', 'We need to verify citations and stop sending unsupported answers.'],
    rubric: [['Find the failure mode', /example|policy|source|wrong|missing/i, 'Ask for examples and the policy source that should support each answer.'], ['Scope a grounded pilot', /retriev|cit|abstain|escalat|approved/i, 'Use approved context and a fallback when evidence is absent.'], ['Design the evaluation', /evaluat|test|support|accurac|metric/i, 'Check cited evidence and include unsupported questions in the evaluation set.']],
    pipeline: ['Authorized retrieval', 'Grounded generation', 'Evidence check'], distractor: 'Unfiltered document dump',
    boss: ['A generated answer quotes a confidential document. What should you do first?', ['Pause the affected route, revoke improper access and escalate to the incident owner', 'Rewrite the answer template', 'Ask the user not to share it'], 0, 'Contain the exposure and involve the correct incident owner before resuming service.'],
  },
  {
    name: 'Customer discovery', summary: 'Find the actual problem behind the feature request.', badge: 'Discovery lead',
    lessons: [
      { title: 'Ask about the last time', text: 'Concrete stories expose real friction better than hypothetical questions. Ask a user to walk through the last instance, tools used, and where they got stuck.', example: '“Can you show me your last reconciliation?” gets better evidence than “Would automation help?”', source: 'roadmap' },
      { title: 'Map the stakeholders', text: 'Identify the daily user, decision maker, technical owner, and anyone who must approve security or data handling. They may have different definitions of success.', example: 'A sales lead wants faster quoting, while finance needs a reliable audit trail.', source: 'roadmap' },
      { title: 'Play back what you heard', text: 'Summarize the current workflow, bottleneck, constraints, and intended outcome. Confirm assumptions and decide what needs investigation before committing.', example: 'Share a short recap: “The manual approval is the bottleneck, not report generation. Can you confirm?”', source: 'roadmap' },
    ],
    quiz: [
      ['Which question is most useful in discovery?', ['Would you buy an AI dashboard?', 'Have you considered our premium plan?', 'Can you walk me through the last time this happened?'], 2, 'Ask for observable evidence, not a hypothetical preference.'],
      ['Who can reveal day-to-day workflow friction?', ['The person doing the work', 'Only the buyer', 'Only your own team'], 0, 'The daily user can show you what actually happens.'],
      ['What belongs in a discovery recap?', ['Promises you haven’t validated', 'The problem, evidence and open questions', 'Only a list of requested features'], 1, 'State assumptions and give the customer a chance to correct them.'],
    ],
    client: 'Jordan', situation: 'Sales asked us for automated quotes, but operations says the process is too complicated to touch.', replies: ['The last deal waited 36 hours for a nonstandard discount approval.', 'A deal-desk analyst and finance approver own that handoff.', 'We need to shorten that wait without bypassing the approval trail.'],
    rubric: [['Ask for a concrete example', /last|walk|show|example/i, 'Ask about the last quote that was blocked.'], ['Involve the right people', /owner|financ|analyst|approv|who/i, 'Find both the working user and the approval owner.'], ['Reflect the real outcome', /wait|time|delay|trail|audit/i, 'Play back both the bottleneck and the audit constraint.']],
    pipeline: ['Workflow interview', 'Stakeholder recap', 'Validated problem'], distractor: 'Feature commitment',
    boss: ['Your sponsor insists the workflow is simple, but operators show five exceptions. What next?', ['Ignore the exceptions', 'Review real examples with both groups and agree on what the pilot excludes', 'Commit to every exception in v1'], 1, 'Make the disagreement concrete without overcommitting scope.'],
  },
  {
    name: 'Scoping and prototyping', summary: 'Ship the smallest thing that teaches you something.', badge: 'Prototype builder',
    lessons: [
      { title: 'Write a bounded scope', text: 'Define the user, outcome, constraints, deliverables, and explicit exclusions. Surface assumptions and dependencies so the sponsor can make tradeoffs.', example: '“Pilot one region; no migration; review data access with security before using customer records.”', source: 'roadmap' },
      { title: 'Prototype the risky part', text: 'A prototype is a vehicle for learning, not a promise of production readiness. Prove the riskiest assumption first using safe test data and a small workload.', example: 'Check whether the data export carries the fields a recommendation needs before building the UI.', source: 'roadmap' },
      { title: 'Set acceptance criteria', text: 'Describe observable conditions for acceptance, including error paths and any review required. Separate must-haves from enhancements.', example: 'Operations can upload one approved CSV and sees a row-level error without partial writes if validation fails.', source: 'roadmap' },
    ],
    quiz: [
      ['Which should a prototype test first?', ['The riskiest assumption', 'The most polished UI detail', 'All features at once'], 0, 'Prototype to retire risk, not to maximize surface area.'],
      ['What makes a scope useful?', ['Only a delivery date', 'A commitment to every request', 'Clear inclusions, exclusions and success criteria'], 2, 'Explicit boundaries make tradeoffs visible.'],
      ['Which is an acceptance criterion?', ['“Feel enterprise-ready”', 'Reject invalid CSV rows with a clear error and no partial write', '“Use the latest framework”'], 1, 'Criteria describe observable behavior.'],
    ],
    client: 'Priya', situation: 'We need every branch migrated this month, but we still don’t know if the export is usable.', replies: ['We can share a scrubbed export from one branch without approvals.', 'One team is ready to try an import; the others can wait for results.', 'We can check row counts and review rejected records before committing to rollout.'],
    rubric: [['Identify the risk', /export|data|field|risk/i, 'Validate the export shape and quality before committing.'], ['Bound the experiment', /one|pilot|branch|scrub|sample/i, 'Pilot one branch with scrubbed test data.'], ['Agree on acceptance', /row|count|validat|criteria|reject/i, 'Compare row counts and make rejection behavior observable.']],
    pipeline: ['Sample data', 'Prototype import', 'Acceptance review'], distractor: 'Global migration',
    boss: ['A sponsor adds three must-have features days before the demo. How do you respond?', ['Agree and hope to deliver', 'Cancel the demo without telling them', 'Show the tradeoffs and agree which objective the demo should prove'], 2, 'Offer explicit choices rather than silently expanding scope.'],
  },
  {
    name: 'Deploy and support', summary: 'Roll out safely, respond to incidents and hand over ownership.', badge: 'Production ready',
    lessons: [
      { title: 'Design a reversible rollout', text: 'Release to a small group first, monitor agreed signals, and know how to disable or roll back the change. Plan for data migrations separately when rollback cannot simply undo state changes.', example: 'Use a feature flag and confirm who can turn it off if error rates exceed the agreed threshold.', source: 'roadmap' },
      { title: 'Respond to incidents clearly', text: 'Contain the problem, confirm impact, assign ownership, and communicate what you know and when the next update will arrive. Diagnose once the blast radius is controlled.', example: 'Pause a failing job to protect downstream systems, and report the queue volume and recovery plan.', source: 'roadmap' },
      { title: 'Hand off a living runbook', text: 'Document dashboards, alerts, common failure modes, escalation contacts, and recovery steps. Walk the owning team through a realistic failure so they can operate without you.', example: 'Have the on-call engineer locate a failed job and demonstrate how to resume it safely.', source: 'roadmap' },
    ],
    quiz: [
      ['What enables a fast rollback of a pilot feature?', ['A feature flag with a named owner', 'A longer release note', 'No monitoring'], 0, 'Make the release reversible and identify who can act.'],
      ['What should an early incident update include?', ['Speculation presented as fact', 'Known impact, current action and next update time', 'Only implementation details'], 1, 'Be specific about known facts, uncertainties and cadence.'],
      ['How do you verify an operational handoff?', ['Send a link and assume it was read', 'Remove all alerts', 'Have the owner practice a realistic recovery using the runbook'], 2, 'A rehearsal shows whether the handoff is usable.'],
    ],
    client: 'Sam', situation: 'Since this morning’s release, some users can’t submit orders. What are you doing about it?', replies: ['The error is isolated to customers in the feature-flag pilot.', 'We can switch off the flag; affected orders were rejected before any payment.', 'Operations needs an update in 15 minutes and a recovery check after rollback.'],
    rubric: [['Confirm impact', /impact|users|scope|pilot|error/i, 'Ask which users are affected and what failed.'], ['Contain the outage', /roll.?back|flag|disabl|contain/i, 'Disable the pilot route and confirm what happened to in-flight work.'], ['Communicate recovery', /update|verify|recover|monitor|status/i, 'Name the next update time and what you will verify.']],
    pipeline: ['Canary rollout', 'Health monitoring', 'Rollback or expand'], distractor: 'Silent production change',
    boss: ['After rollback, error rates recover but five orders remain unconfirmed. What next?', ['Close the incident immediately', 'Reconcile affected orders before retrying, and update stakeholders', 'Blindly replay everything'], 1, 'Verify state and prevent duplicate side effects before replaying work.'],
  },
]
