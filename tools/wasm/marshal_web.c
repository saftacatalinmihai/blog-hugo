/* Browser host for unravel-marshal-ui. Use the same app entry points as
   marshal_hot_host.c, without dlopen, the rebuild command or a blocking loop. */
#include <stdio.h>
#include <emscripten/emscripten.h>
#include "marshal_hot_api.h"

void app_init(AppState *state);
void app_frame(AppState *state);
static AppState state;

static void frame(void)
{
    app_frame(&state);
}

int main(void)
{
    SetConfigFlags(FLAG_MSAA_4X_HINT);
    InitWindow(1152, 720, "Marshal UI");
    SetExitKey(KEY_NULL);
    app_init(&state);
    marshal_boolean_root_set(state.config, "music_enabled", FALSE);
    emscripten_set_main_loop(frame, 0, 1);
    return 0;
}
