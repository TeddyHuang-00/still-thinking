# Releases

A folder for each version of the save, which is raised in `crates/engine/src/save.rs`.
Raise it when the format changes, or when there is something new that players should
hear about. A folder may hold

- `step.ts`, which turns a game from the version before into one of this version. A save
  takes one step after another. Never change a step that has been released.
- `news.ts`, which gives the update a name and shows what is new. Players see it once, when they come back with an
  older save, and find it in the menu afterwards. Only what changes how the game is
  played or looks belongs here.

Both are fetched only by players who need them. Nothing else has to be registered.
