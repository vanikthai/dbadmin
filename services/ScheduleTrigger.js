// services/ScheduleTrigger.js

import scheduleTimeline from "./ScheduleTimeline.js"
import { getDB } from "../config/database.js"

class ScheduleTrigger {

  /* =========================================
     AFTER CREATE
  ========================================= */

  async afterCreate(databaseName, schedule){

    try{

      console.log("Trigger afterCreate:", schedule?.schedule_date)

      if(schedule?.schedule_date){
        await scheduleTimeline.refresh(databaseName, schedule.schedule_date)
      }

    }catch(err){

      console.error("Trigger afterCreate error:", err.message)

    }

  }

  /* =========================================
     AFTER UPDATE
  ========================================= */

  async afterUpdate(databaseName, schedule){

    try{

      console.log("Trigger afterUpdate:", schedule?.schedule_date)

      if(schedule?.schedule_date){
        await scheduleTimeline.refresh(databaseName, schedule.schedule_date)
      }

    }catch(err){

      console.error("Trigger afterUpdate error:", err.message)

    }

  }

  /* =========================================
     AFTER DELETE
  ========================================= */

  async afterDelete(databaseName, schedule){

    try{

      console.log("Trigger afterDelete:", schedule?.schedule_date)

      if(schedule?.schedule_date){
        await scheduleTimeline.refresh(databaseName, schedule.schedule_date)
      }

    }catch(err){

      console.error("Trigger afterDelete error:", err.message)

    }

  }

}

export default new ScheduleTrigger()