<?php

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

final class HomeController
{
    #[Route('/home', name: 'app_home')]
    public function index(): JsonResponse
    {
        return new JsonResponse(['service' => 'PicoPoix']);
    }
}
