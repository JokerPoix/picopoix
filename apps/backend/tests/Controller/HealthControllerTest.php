<?php

namespace App\Tests\Controller;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class HealthControllerTest extends WebTestCase
{
    public function testHealth(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/health');

        self::assertResponseIsSuccessful();
        self::assertResponseHeaderSame('Content-Type', 'application/json');
        self::assertTrue($client->getResponse()->headers->hasCacheControlDirective('no-store'));
        self::assertJsonStringEqualsJsonString(
            '{"status":"ok","service":"picopoix-backend"}',
            $client->getResponse()->getContent()
        );
    }

    public function testPostIsNotAllowed(): void
    {
        $client = static::createClient();
        $client->request('POST', '/api/health');

        self::assertResponseStatusCodeSame(405);
    }
}
