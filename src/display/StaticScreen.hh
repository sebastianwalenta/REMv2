#pragma once
#include "DisplayScreen.hh"
#include "DisplayToken.hh"
#include "TokenView.hh"

class StaticScreen : public DisplayScreen
{
private:
    DisplayToken content;
    TokenView view;
    unsigned long refreshedAt = 0;
    bool redraw = true;

public:
    StaticScreen(const std::string& name, const DisplayToken& content)
    : DisplayScreen(name), content(content) {}

    void setContent(const DisplayToken& token)
    {
        content = token;
        redraw = true;
    }

    void onEnter(unsigned long) override { redraw = true; }

    void update(UniversalDisplay* display, unsigned long now) override
    {
        if (!redraw && now - refreshedAt < DISPLAY_REFRESH_INTERVAL_MS) return;
        refreshedAt = now;
        if (!view.draw(display, content, redraw) && redraw)
        {
            display->clear();
            view.reset();
        }
        redraw = false;
    }
};
