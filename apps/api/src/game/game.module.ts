import { Module } from '@nestjs/common';
import { GameController } from './game.controller.js';
import { GameService } from './game.service.js';
import { RANDOM } from './questions.js';
import { StatsService } from './stats.service.js';

@Module({
  controllers: [GameController],
  providers: [GameService, StatsService, { provide: RANDOM, useValue: Math.random }],
})
export class GameModule {}
