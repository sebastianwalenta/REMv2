#pragma once
#include <string>
#include "DisplayToken.hh"
#include "UniversalDisplay.hh"

class TokenView
{
private:
    std::string lastText;

public:
    bool draw(UniversalDisplay* display, const DisplayToken& token, bool force)
    {
        if (token.bitmap != nullptr)
        {
            if (force) display->drawBitmap(*token.bitmap);
            return true;
        }

        std::string text = token.readText();
        if (text.empty()) return false;
        if (force || text != lastText) display->write(text);
        lastText = text;
        return true;
    }

    void reset() { lastText.clear(); }
};
