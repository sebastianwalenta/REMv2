#pragma once
#include <vector>
#include "../objects/GroupBlock.hh"
#include "modelprofile.hh"

class ModelProvider
{
private:
    std::vector<GroupBlock*> Groups;
    std::vector<Sensor<GyroAcceleratorDataStruct>*> Sensors;
    ModelProfile* modelProfile;
public:
    ModelProvider();
    void LoadModel();
    std::vector<GroupBlock*> GetGroups();
    std::vector<Sensor<GyroAcceleratorDataStruct>*> GetSensors();
    void LoadDisplay(DisplayController* display);
};