import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { QueryService } from 'src/query/query.service';
import { DataSource } from 'typeorm';
import { QueryParams } from './types/queryParams.type';

// Detecta listas IN vacías (p. ej. "customer_number IN ()"), que se producen
// cuando el usuario no tiene clientes asignados y el front envía la lista vacía.
const EMPTY_IN_LIST = /\bIN\s*\(\s*\)/i;

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    @InjectDataSource('mssqlConnection') // In
    private readonly dataSource: DataSource,
    private readonly queryService: QueryService,
  ) {}

  async getViewDate(query: QueryParams, user: any): Promise<any[]> {
    const queryCode = await this.queryService.getQueryOrFail(query.name);
    const queryRunner = this.dataSource.createQueryRunner();

    try {
      await queryRunner.connect(); // Conectar al QueryRunner
      const result = await queryRunner.query(queryCode.query, query.params);
      return result;
    } catch (error) {
      this.logger.error(`Falló la consulta "${query.name}"`, error?.stack);
      throw new InternalServerErrorException(
        `Falló la consulta "${query.name}"`,
      );
    } finally {
      await queryRunner.release(); // Liberar la conexión
    }
  }

  async getRawData(query: QueryParams, user: any): Promise<any[]> {
    const queryCode = await this.queryService.getQueryOrFail(query.name);
    const sql = `${queryCode.query}${query.params?.[0] ?? ''}`;

    // Sin elementos en el IN no hay resultados posibles: evitamos enviar SQL
    // inválido ("Incorrect syntax near ')'") al servidor.
    if (EMPTY_IN_LIST.test(sql)) {
      return [];
    }

    const queryRunner = this.dataSource.createQueryRunner();

    try {
      await queryRunner.connect(); // Conectar al QueryRunner
      const result = await queryRunner.query(sql);
      return result;
    } catch (error) {
      this.logger.error(`Falló la consulta "${query.name}"`, error?.stack);
      throw new InternalServerErrorException(
        `Falló la consulta "${query.name}"`,
      );
    } finally {
      await queryRunner.release(); // Liberar la conexión
    }
  }

  async getQuery(name: string): Promise<any> {
    return await this.queryService.getQuery(name);
  }
}
