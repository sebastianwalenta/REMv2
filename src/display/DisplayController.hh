#pragma once
#include <mutex>
#include <string>
#include <vector>
#include "Bitmap.hh"
#include "DisplayRotator.hh"
#include "DisplayScreen.hh"
#include "DisplayToken.hh"
#include "StaticScreen.hh"

struct DisplayTokenInfo
{
    unsigned long id;
    std::string label;
    bool unlimited;
    unsigned long remainingMs;
};

struct DisplayState
{
    std::vector<std::string> screens;
    size_t activeScreen;
    std::vector<std::string> images;
    std::vector<DisplayTokenInfo> tokens;
};

class DisplayController
{
public:
    DisplayController(UniversalDisplay* display);

    void addScreen(DisplayScreen* screen);
    void addImage(const Bitmap* image);
    const Bitmap* getImage(size_t index);

    bool push(const DisplayToken& token);
    bool remove(unsigned long id);
    bool show(size_t screenIndex);
    void showStatic(const DisplayToken& content);

    DisplayState getState();
    void update();

private:
    UniversalDisplay* display;
    DisplayRotator* rotator;
    StaticScreen* staticScreen;
    std::vector<DisplayScreen*> screens;
    std::vector<const Bitmap*> images;
    std::mutex mutex;
    size_t active = 0;
    bool announcing = false;
    unsigned long announcedAt = 0;
    unsigned long announceMs = 0;

    void activate(size_t screenIndex, unsigned long now);
    void stopAnnouncing(unsigned long now);
};
