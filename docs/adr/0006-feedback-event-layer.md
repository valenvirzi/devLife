# Store actions emit typed Feedback Events instead of components calling toasts

Feedback (notifications, floating numbers, celebrations, sound, haptics) was built by each component calling `toast.*` with hand-concatenated strings, which made consistent juice impossible and scattered copy across ~50 call sites. We decided that store actions translate engine results into a typed `FeedbackEvent` union, and independent subscribers (notifications, floaters, celebrations, audio, haptics) map events to output through one table. We picked this over a richer toast API alone because sound, haptics and animation need the same semantic moments, and one mapping table keeps "how loud is this moment" a one-place decision.

## Consequences

- Components no longer import the toast store for game outcomes. They may emit UI-only events.
- Engine functions stay unaware of feedback: they return results, and the store adapter emits events.
- Reduced-motion, sound and haptics settings are applied inside subscribers, never at call sites.
