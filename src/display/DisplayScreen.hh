#pragma once
#include <string>
#include "UniversalDisplay.hh"

class DisplayScreen
{
public:
    const std::string name;

    DisplayScreen(const std::string& name) : name(name) {}
    virtual ~DisplayScreen() {}

    virtual void onEnter(unsigned long now) = 0;
    virtual void update(UniversalDisplay* display, unsigned long now) = 0;
};
