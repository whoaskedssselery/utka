import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  answerRequestSchema,
  leaderboardQuerySchema,
  questionRequestSchema,
  type AnswerResult,
  type Leaderboard,
  type Question,
  type Stats,
} from '@utka/shared';
import { createZodDto } from 'nestjs-zod';
import { AuthGuard, UserId } from '../auth/session.js';
import { GameService } from './game.service.js';
import { StatsService } from './stats.service.js';

class QuestionRequestDto extends createZodDto(questionRequestSchema) {}
class AnswerRequestDto extends createZodDto(answerRequestSchema) {}
class LeaderboardQueryDto extends createZodDto(leaderboardQuerySchema) {}

@ApiTags('game')
@Controller('game')
export class GameController {
  constructor(
    private readonly game: GameService,
    private readonly statsService: StatsService,
  ) {}

  @Post('questions')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  question(@UserId() userId: string, @Body() body: QuestionRequestDto): Promise<Question> {
    return this.game.question(userId, body.mode);
  }

  @Post('questions/:id/answer')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  answer(
    @UserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AnswerRequestDto,
  ): Promise<AnswerResult> {
    return this.game.answer(userId, id, body.answer);
  }

  @Get('stats')
  @UseGuards(AuthGuard)
  stats(@UserId() userId: string): Promise<Stats> {
    return this.statsService.forUser(userId);
  }

  @Get('leaderboard')
  leaderboard(@Query() query: LeaderboardQueryDto): Promise<Leaderboard> {
    return this.statsService.leaderboard(query);
  }
}
