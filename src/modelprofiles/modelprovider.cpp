#include "modelprovider.hh"
#include "R18ModelProfile.hh"
#include "RCBenchyProfile.hh"

ModelProvider::ModelProvider()
{
#ifdef REM_MODEL_PROFILE
    modelProfile = new REM_MODEL_PROFILE();
#else
    modelProfile = new RCBenchyProfile();
#endif
    this->LoadModel();
}
void ModelProvider::LoadModel() 
{
    this->Groups = modelProfile->LoadModel();
    this->Sensors = modelProfile->LoadSensors();
  //TODO:check if local exist or fall back to default

}
std::vector<GroupBlock*> ModelProvider::GetGroups()
{
    return this->Groups;
}
std::vector<Sensor<GyroAcceleratorDataStruct>*> ModelProvider::GetSensors()
{
    return this->Sensors;
}
void ModelProvider::LoadDisplay(DisplayController* display)
{
    modelProfile->LoadDisplay(display);
}
