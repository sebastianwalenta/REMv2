#pragma once
#include <vector>
#include "../objects/GroupBlock.hh"
#include "../display/DisplayController.hh"
#include "../display/StatusTokens.hh"
#include "../sensors/Sensor.hh"

class ModelProfile{
public:
    virtual std::vector<GroupBlock*> LoadModel() = 0;
    virtual std::vector<Sensor<GyroAcceleratorDataStruct>*> LoadSensors() { return {}; }
    virtual void LoadDisplay(DisplayController* display)
    {
        display->push(DisplayToken("REMv2"));
        display->push(ipToken());
        display->push(hostToken());
        display->push(signalToken());
    }
    virtual ~ModelProfile() {}
};
