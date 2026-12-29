import { Module } from '@nestjs/common';
import { VesselAisService } from './vessel-ais.service';
import { VesselsController } from './vessels.controller';
import { VesselsService } from './vessels.service';

@Module({
  controllers: [VesselsController],
  providers: [VesselsService, VesselAisService],
  exports: [VesselsService],
})
export class VesselsModule {}
