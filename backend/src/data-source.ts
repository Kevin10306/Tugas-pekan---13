import 'dotenv/config';
import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { Note, User } from './entities';

export const dbOptions: DataSourceOptions = {
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [User, Note],
  migrations: [__dirname + '/migrations/*.js'],
  synchronize: false, // skema hanya berubah lewat migrasi
};

export default new DataSource(dbOptions);
