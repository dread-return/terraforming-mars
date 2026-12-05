import {expect} from 'chai';
import {postgresUrl} from '../../src/server/database/utils';

describe('database utils', () => {
  it('uses POSTGRES_HOST, else Heroku\'s DATABASE_URL, else no Postgres', () => {
    expect(postgresUrl({POSTGRES_HOST: 'postgres://a', DATABASE_URL: 'postgres://b'})).eq('postgres://a');
    expect(postgresUrl({DATABASE_URL: 'postgres://b'})).eq('postgres://b');
    expect(postgresUrl({POSTGRES_HOST: '', DATABASE_URL: 'postgres://b'})).eq('postgres://b');
    expect(postgresUrl({})).is.undefined;
  });
});
