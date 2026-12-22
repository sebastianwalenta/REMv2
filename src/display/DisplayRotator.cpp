#include "DisplayRotator.hh"

DisplayRotator::DisplayRotator(const std::string& name, unsigned long intervalMs)
: DisplayScreen(name), intervalMs(intervalMs)
{
}

bool DisplayRotator::push(DisplayToken token, unsigned long now)
{
    removeExpired(now);
    if (tokens.full() && !removeOldestLimited(now)) return false;

    if (tokens.empty())
    {
        shownAt = now;
        redraw = true;
    }
    token.createdAt = now;
    token.id = nextId++;
    return tokens.push(token);
}

bool DisplayRotator::remove(unsigned long id, unsigned long now)
{
    for (size_t i = 0; i < tokens.size(); i++)
    {
        if (tokens.at(i).id == id)
        {
            removeToken(i, now);
            return true;
        }
    }
    return false;
}

void DisplayRotator::focusNewest(unsigned long now)
{
    if (tokens.empty()) return;
    tokens.moveTo(tokens.size() - 1);
    shownAt = now;
    redraw = true;
}

DisplayRotator::TokenBuffer& DisplayRotator::getTokens(unsigned long now)
{
    removeExpired(now);
    return tokens;
}

void DisplayRotator::onEnter(unsigned long now)
{
    shownAt = now;
    redraw = true;
    blank = false;
}

void DisplayRotator::update(UniversalDisplay* display, unsigned long now)
{
    removeExpired(now);
    if (tokens.empty())
    {
        showBlank(display);
        return;
    }

    if (now - shownAt >= intervalMs)
    {
        tokens.next();
        showNext(display, now);
    }
    else if (redraw || now - refreshedAt >= DISPLAY_REFRESH_INTERVAL_MS)
    {
        refreshedAt = now;
        if (!drawCurrent(display)) showNext(display, now);
    }
}

void DisplayRotator::removeToken(size_t index, unsigned long now)
{
    if (index == tokens.currentIndex())
    {
        shownAt = now;
        redraw = true;
    }
    tokens.removeAt(index);
}

void DisplayRotator::removeExpired(unsigned long now)
{
    for (size_t i = tokens.size(); i > 0; i--)
    {
        if (tokens.at(i - 1).isExpired(now)) removeToken(i - 1, now);
    }
}

bool DisplayRotator::removeOldestLimited(unsigned long now)
{
    for (size_t i = 0; i < tokens.size(); i++)
    {
        if (!tokens.at(i).isUnlimited())
        {
            removeToken(i, now);
            return true;
        }
    }
    return false;
}

void DisplayRotator::showNext(UniversalDisplay* display, unsigned long now)
{
    shownAt = refreshedAt = now;
    if (tokens.size() > 1) redraw = true;

    for (size_t i = 0; i < tokens.size(); i++)
    {
        if (drawCurrent(display)) return;
        tokens.next();
    }
    showBlank(display);
}

void DisplayRotator::showBlank(UniversalDisplay* display)
{
    if (!blank) display->clear();
    blank = true;
    redraw = false;
    view.reset();
}

bool DisplayRotator::drawCurrent(UniversalDisplay* display)
{
    if (!view.draw(display, tokens.current(), redraw)) return false;
    redraw = false;
    blank = false;
    return true;
}
