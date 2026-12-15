<?php

namespace App\Http\Controllers\Api;

use App\Enums\AnalysisStatus;
use App\Exceptions\AnalysisNotFinishedException;
use App\Http\Controllers\Controller;
use App\Models\Analysis;
use App\Services\Reports\ReviewReportBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * The Review report tab (F22): the Markdown report, built from accepted
 * findings and the PR summary. Any member of the repository may read it.
 */
class ReviewReportController extends Controller
{
    public function __construct(private readonly ReviewReportBuilder $reports) {}

    /** GET /api/analyses/{id}/review  ->  200 { markdown_body } */
    public function show(Analysis $analysis): JsonResponse
    {
        $this->authorizeReport($analysis);

        return response()->json(['markdown_body' => $this->reports->build($analysis)]);
    }

    /** GET /api/analyses/{id}/review/download  ->  the same report as a .md file */
    public function download(Analysis $analysis): Response
    {
        $this->authorizeReport($analysis);

        return response($this->reports->build($analysis), 200, [
            'Content-Type' => 'text/markdown; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.$this->reports->fileName($analysis).'"',
        ]);
    }

    private function authorizeReport(Analysis $analysis): void
    {
        Gate::authorize('view', $analysis);

        if ($analysis->status !== AnalysisStatus::Done) {
            throw new AnalysisNotFinishedException;
        }
    }
}
