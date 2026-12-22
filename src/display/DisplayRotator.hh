#pragma once
#include "DisplayScreen.hh"
#include "DisplayToken.hh"
#include "TokenView.hh"
#include "../common/CircularBuffer.hh"
#include "../config/env.hh"

class DisplayRotator : public DisplayScreen
{
public:
    typedef CircularBuffer<DisplayToken, DISPLAY_MAX_TOKENS> TokenBuffer;

    DisplayRotator(const std::string& name, unsigned long intervalMs = DISPLAY_ROTATE_INTERVAL_MS);

    bool push(DisplayToken token, unsigned long now);
    bool remove(unsigned long id, unsigned long now);
    void focusNewest(unsigned long now);
    TokenBuffer& getTokens(unsigned long now);

    void onEnter(unsigned long now) override;
    void update(UniversalDisplay* display, unsigned long now) override;

private:
    TokenBuffer tokens;
    TokenView view;
    unsigned long intervalMs;
    unsigned long nextId = 1;
    unsigned long shownAt = 0;
    unsigned long refreshedAt = 0;
    bool redraw = false;
    bool blank = true;

    void removeToken(size_t index, unsigned long now);
    void removeExpired(unsigned long now);
    bool removeOldestLimited(unsigned long now);
    bool drawCurrent(UniversalDisplay* display);
    void showNext(UniversalDisplay* display, unsigned long now);
    void showBlank(UniversalDisplay* display);
};
