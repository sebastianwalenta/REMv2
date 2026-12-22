#include "DisplayController.hh"
#include <Arduino.h>

static const size_t ROTATOR_INDEX = 0;
static const size_t STATIC_INDEX = 1;

DisplayController::DisplayController(UniversalDisplay* display)
: display(display),
  rotator(new DisplayRotator("Buffer")),
  staticScreen(new StaticScreen("Statický obsah", DisplayToken("REMv2")))
{
    screens.push_back(rotator);
    screens.push_back(staticScreen);
}

void DisplayController::addScreen(DisplayScreen* screen)
{
    std::lock_guard<std::mutex> lock(mutex);
    screens.push_back(screen);
}

void DisplayController::addImage(const Bitmap* image)
{
    std::lock_guard<std::mutex> lock(mutex);
    images.push_back(image);
}

const Bitmap* DisplayController::getImage(size_t index)
{
    std::lock_guard<std::mutex> lock(mutex);
    return index < images.size() ? images[index] : nullptr;
}

bool DisplayController::push(const DisplayToken& token)
{
    std::lock_guard<std::mutex> lock(mutex);
    unsigned long now = millis();
    if (!rotator->push(token, now)) return false;

    if (!token.isUnlimited())
    {
        rotator->focusNewest(now);
        announcing = true;
        announcedAt = now;
        announceMs = token.ttlMs < DISPLAY_ROTATE_INTERVAL_MS ? token.ttlMs : DISPLAY_ROTATE_INTERVAL_MS;
    }
    return true;
}

bool DisplayController::remove(unsigned long id)
{
    std::lock_guard<std::mutex> lock(mutex);
    unsigned long now = millis();
    stopAnnouncing(now);
    return rotator->remove(id, now);
}

bool DisplayController::show(size_t screenIndex)
{
    std::lock_guard<std::mutex> lock(mutex);
    if (screenIndex >= screens.size()) return false;
    activate(screenIndex, millis());
    return true;
}

void DisplayController::showStatic(const DisplayToken& content)
{
    std::lock_guard<std::mutex> lock(mutex);
    staticScreen->setContent(content);
    activate(STATIC_INDEX, millis());
}

DisplayState DisplayController::getState()
{
    std::lock_guard<std::mutex> lock(mutex);
    unsigned long now = millis();
    DisplayState state;
    state.activeScreen = active;
    for (DisplayScreen* screen : screens) state.screens.push_back(screen->name);
    for (const Bitmap* image : images) state.images.push_back(image->name);

    DisplayRotator::TokenBuffer& tokens = rotator->getTokens(now);
    for (size_t i = 0; i < tokens.size(); i++)
    {
        const DisplayToken& token = tokens.at(i);
        DisplayTokenInfo info;
        info.id = token.id;
        info.label = token.label();
        info.unlimited = token.isUnlimited();
        info.remainingMs = info.unlimited ? 0 : token.ttlMs - (now - token.createdAt);
        state.tokens.push_back(info);
    }
    return state;
}

void DisplayController::update()
{
    std::lock_guard<std::mutex> lock(mutex);
    unsigned long now = millis();
    if (announcing && now - announcedAt >= announceMs) stopAnnouncing(now);

    DisplayScreen* screen = announcing ? rotator : screens[active];
    screen->update(display, now);
}

void DisplayController::activate(size_t screenIndex, unsigned long now)
{
    announcing = false;
    active = screenIndex;
    screens[active]->onEnter(now);
}

void DisplayController::stopAnnouncing(unsigned long now)
{
    if (!announcing) return;
    announcing = false;
    if (active != ROTATOR_INDEX) screens[active]->onEnter(now);
}
